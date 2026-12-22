// Workout sessions + the on-device journal. Pure logic and localStorage helpers —
// no React. A session is built from a plan's weekly split (plans.ts) and the
// exercise library, so nothing is defined twice.
//
// PRESCRIPTION: plans.ts only describes sets/reps in prose (`structure`). The
// numbers below mirror that prose per plan so the player and the text agree.
// Timed holds (planks, mobility) get seconds instead of reps.
//
// JOURNAL: stored only in the browser (key JOURNAL_KEY). Nothing is sent anywhere.

import { EXERCISE_BY_ID, type Exercise } from "./exerciseLibrary";
import type { Plan, PlanSlug } from "./plans";

export const JOURNAL_KEY = "gf-fit-journal-v1";
export const PLAN_KEY = "gf-fit-plan-v1";
export const REST_SECONDS = 40;
/** Clean UI sans for the dark training panels (display numerals keep Bebas). */
export const SANS = "ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif";


/** Sets × reps per plan — mirrors the `structure` text in plans.ts. */
const PRESCRIPTION: Record<PlanSlug, { sets: number; reps: string }> = {
  "lean-down": { sets: 2, reps: "10–12" },
  build: { sets: 3, reps: "8–12" },
  "tone-up": { sets: 3, reps: "12–15" },
  "stay-healthy": { sets: 2, reps: "10–12" },
  energize: { sets: 2, reps: "10–12" },
};

/** Holds and mobility moves are timed; everything else counts reps. */
const TIMED_RE = /plank|side_bridge|stretch|circle|hold|90_90|wall_sit/i;

export type Step = {
  exercise: Exercise;
  mode: "reps" | "time";
  sets: number;
  /** e.g. "10–12" — rep-mode only. */
  reps: string;
  /** Hold length — time-mode only. */
  seconds: number;
};

export function isTimed(ex: Exercise): boolean {
  return TIMED_RE.test(ex.id);
}

export function buildSteps(plan: Plan, dayName: string): Step[] {
  const day = plan.weeklySplit.find((d) => d.day === dayName);
  if (!day) return [];
  const rx = PRESCRIPTION[plan.slug];
  return day.exerciseIds
    .map((id) => EXERCISE_BY_ID[id])
    .filter((e): e is Exercise => Boolean(e))
    .map((exercise) => {
      const timed = isTimed(exercise);
      const mobility = /stretch|circle|90_90/i.test(exercise.id);
      return {
        exercise,
        mode: timed ? "time" : "reps",
        // Mobility moves are one pass; holds follow the plan's set count.
        sets: timed && mobility ? 1 : rx.sets,
        reps: rx.reps,
        seconds: mobility ? 30 : exercise.level === "beginner" ? 20 : 40,
      } satisfies Step;
    });
}

/** Rough session length in minutes (work + rest), for the day card. */
export function estimateMinutes(steps: Step[]): number {
  let secs = 0;
  for (const s of steps) {
    const work = s.mode === "time" ? s.seconds : 40; // ~40 s per rep set
    secs += s.sets * (work + REST_SECONDS);
  }
  return Math.max(5, Math.round(secs / 60));
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const todayName = () => WEEKDAYS[new Date().getDay()];

// ── Journal ──────────────────────────────────────────────────────────────────

export type LoggedSet = { reps?: number; weight?: number; seconds?: number };
export type LoggedExercise = { id: string; name: string; sets: LoggedSet[] };
export type JournalSession = {
  /** ISO timestamp the session finished. */
  at: string;
  planSlug: PlanSlug;
  day: string;
  durationSec: number;
  /** Unit the logged weights were entered in. */
  unit?: "lb" | "kg";
  exercises: LoggedExercise[];
};

export function loadJournal(): JournalSession[] {
  try {
    const raw = window.localStorage.getItem(JOURNAL_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as JournalSession[]) : [];
  } catch {
    return [];
  }
}

export function saveSession(s: JournalSession): void {
  try {
    const all = loadJournal();
    all.push(s);
    // Keep the last 400 sessions — plenty, and bounded.
    window.localStorage.setItem(JOURNAL_KEY, JSON.stringify(all.slice(-400)));
  } catch {
    // storage full / blocked — the workout still completed
  }
}

export function clearJournal(): void {
  try {
    window.localStorage.removeItem(JOURNAL_KEY);
  } catch {
    /* ignore */
  }
}

/** Local-date key (YYYY-MM-DD) so "today" follows the user's clock, not UTC. */
export function dateKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Monday of the week containing `d`, as a Date at local midnight. */
export function weekStart(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const back = (x.getDay() + 6) % 7; // Mon=0
  x.setDate(x.getDate() - back);
  return x;
}

/** Day names completed in the current Mon–Sun week. */
export function doneThisWeek(journal: JournalSession[], now = new Date()): Set<string> {
  const start = weekStart(now).getTime();
  const end = start + 7 * 86_400_000;
  const out = new Set<string>();
  for (const s of journal) {
    const t = new Date(s.at).getTime();
    if (t >= start && t < end) out.add(WEEKDAYS[new Date(s.at).getDay()]);
  }
  return out;
}

/** Consecutive days ending today (or yesterday) with at least one session. */
export function streakDays(journal: JournalSession[], now = new Date()): number {
  const days = new Set(journal.map((s) => dateKey(new Date(s.at))));
  const cur = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(dateKey(cur))) cur.setDate(cur.getDate() - 1);
  let n = 0;
  while (days.has(dateKey(cur))) {
    n++;
    cur.setDate(cur.getDate() - 1);
  }
  return n;
}

/** Best (heaviest) logged weight per session for one exercise, oldest → newest. */
export function weightHistory(journal: JournalSession[], exerciseId: string): { at: string; weight: number }[] {
  const out: { at: string; weight: number }[] = [];
  for (const s of journal) {
    const ex = s.exercises.find((e) => e.id === exerciseId);
    if (!ex) continue;
    const w = Math.max(0, ...ex.sets.map((x) => x.weight ?? 0));
    if (w > 0) out.push({ at: s.at, weight: w });
  }
  return out;
}

export function fmtClock(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
