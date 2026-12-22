"use client";

// The "train" front of a plan page: a Mon–Sun week strip, the selected day laid out
// as a clean move list, and a big Start button that opens the guided player.
// Journal progress (done-this-week ticks, streak) is read from this device only.

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Plan } from "../lib/plans";
import {
  PLAN_KEY,
  SANS,
  buildSteps,
  doneThisWeek,
  estimateMinutes,
  loadJournal,
  streakDays,
  todayName,
  type JournalSession,
} from "../lib/workout";
import WorkoutPlayer from "./WorkoutPlayer";

const ABBR: Record<string, string> = {
  Monday: "MON", Tuesday: "TUE", Wednesday: "WED", Thursday: "THU", Friday: "FRI", Saturday: "SAT", Sunday: "SUN",
};

export default function TrainPanel({ plan }: { plan: Plan }) {
  const [today, setToday] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [journal, setJournal] = useState<JournalSession[]>([]);
  const [playing, setPlaying] = useState(false);

  // One-time hydration from the browser (day/clock and journal aren't known on the server).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(todayName());
    setJournal(loadJournal());
    try {
      window.localStorage.setItem(PLAN_KEY, plan.slug);
    } catch {
      /* ignore */
    }
  }, [plan.slug]);

  const sel = picked ?? today ?? plan.weeklySplit[0].day;
  const day = plan.weeklySplit.find((d) => d.day === sel) ?? plan.weeklySplit[0];
  const steps = buildSteps(plan, day.day);
  const done = doneThisWeek(journal);
  const streak = streakDays(journal);
  const trainingDays = plan.weeklySplit.filter((d) => d.exerciseIds.length > 0).length;

  return (
    <section className="keep-dark rounded-2xl bg-[#0b0b09] p-4 text-[#f5f1e6] sm:p-5" style={{ fontFamily: SANS }} aria-label="Your training week">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-display text-sm tracking-[0.3em] text-[#ffd60a]">THIS WEEK</p>
        <p className="text-xs text-[#f5f1e6]/60">
          {[...done].filter((d) => plan.weeklySplit.find((x) => x.day === d && x.exerciseIds.length)).length} of {trainingDays} sessions
          {streak > 1 ? ` · ${streak}-day streak` : ""}
        </p>
      </div>

      {/* Week strip */}
      <div className="mt-3 grid grid-cols-7 gap-1.5" role="tablist">
        {plan.weeklySplit.map((d) => {
          const rest = d.exerciseIds.length === 0;
          const active = d.day === sel;
          const isToday = d.day === today;
          return (
            <button
              key={d.day}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setPicked(d.day)}
              className={`flex flex-col items-center gap-1 rounded-xl py-2.5 transition-colors ${
                active ? "bg-[#ffd60a] text-black" : "bg-white/[0.07] text-[#f5f1e6] hover:bg-white/15"
              }`}
            >
              <span className="font-display text-xs tracking-widest">{ABBR[d.day]}</span>
              <span className="text-base leading-none" aria-hidden>
                {done.has(d.day) && !rest ? "✓" : rest ? "·" : "●"}
              </span>
              <span className={`h-1 w-1 rounded-full ${isToday ? (active ? "bg-black" : "bg-[#ffd60a]") : "bg-transparent"}`} aria-hidden />
              <span className="sr-only">{rest ? "rest day" : done.has(d.day) ? "done" : "workout"}{isToday ? ", today" : ""}</span>
            </button>
          );
        })}
      </div>

      {/* Selected day */}
      <div className="mt-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-4xl leading-none">{day.day}</h2>
            <p className="mt-1 text-sm text-[#f5f1e6]/70">{day.focus}</p>
          </div>
          {steps.length > 0 && (
            <p className="font-display text-sm tracking-widest text-[#f5f1e6]/60">~{estimateMinutes(steps)} MIN</p>
          )}
        </div>

        {steps.length === 0 ? (
          <p className="mt-4 rounded-xl bg-white/[0.07] p-4 text-sm leading-relaxed text-[#f5f1e6]/80">
            No session today — {day.focus.toLowerCase()}. Rest days are when the work pays off.
          </p>
        ) : (
          <>
            <ul className="mt-4 flex flex-col">
              {steps.map((s, i) => (
                <li key={s.exercise.id + i} className={`px-4 py-3 ${i === 0 ? "border-l-4 border-[#ffd60a] bg-[#ffd60a]/10" : "border-l-4 border-transparent"}`}>
                  <p className="text-lg">
                    <span className="text-[#ffd60a]">{s.sets}×</span> {s.exercise.name}
                  </p>
                  <p className="text-sm text-[#f5f1e6]/60">{s.mode === "time" ? `${s.seconds} secs` : `${s.reps} reps`}</p>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setPlaying(true)}
              className="mt-5 w-full rounded-full bg-[#ffd60a] py-4 font-display text-xl tracking-widest text-black transition-opacity hover:opacity-90"
            >
              START WORKOUT
            </button>
          </>
        )}
        <div className="mt-3 text-center">
          <Link href="/fitness/journal" className="text-xs text-[#f5f1e6]/60 underline hover:text-[#ffd60a]">
            Open my journal
          </Link>
        </div>
      </div>

      {playing && (
        <WorkoutPlayer
          steps={steps}
          planSlug={plan.slug}
          day={day.day}
          onClose={() => {
            setPlaying(false);
            setJournal(loadJournal());
          }}
        />
      )}
    </section>
  );
}
