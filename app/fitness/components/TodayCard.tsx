"use client";

// Top of /fitness: "Today" — the saved plan's workout for today with one-tap start,
// or a nudge to pick a plan. Reads the last-opened plan from this device only.

import { useEffect, useState } from "react";
import Link from "next/link";
import { PLAN_BY_SLUG, type Plan } from "../lib/plans";
import { PLAN_KEY, SANS, buildSteps, doneThisWeek, estimateMinutes, loadJournal, streakDays, todayName, type JournalSession } from "../lib/workout";
import WorkoutPlayer from "./WorkoutPlayer";

export default function TodayCard() {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [day, setDay] = useState("");
  const [journal, setJournal] = useState<JournalSession[]>([]);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      const slug = window.localStorage.getItem(PLAN_KEY);
      if (slug && PLAN_BY_SLUG[slug]) setPlan(PLAN_BY_SLUG[slug]);
    } catch {
      /* ignore */
    }
    setDay(todayName());
    setJournal(loadJournal());
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  if (!ready) return <div className="mt-8 h-48 rounded-2xl bg-[#0b0b09]" aria-hidden />;

  const steps = plan ? buildSteps(plan, day) : [];
  const split = plan?.weeklySplit.find((d) => d.day === day);
  const doneToday = doneThisWeek(journal).has(day);
  const streak = streakDays(journal);

  return (
    <section className="keep-dark mt-8 rounded-2xl bg-[#0b0b09] p-5 text-[#f5f1e6]" style={{ fontFamily: SANS }} aria-label="Today">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-display text-sm tracking-[0.3em] text-[#ffd60a]">TODAY · {day.toUpperCase()}</p>
        {streak > 0 && <p className="text-xs text-[#f5f1e6]/60">{streak}-day streak</p>}
      </div>

      {!plan ? (
        <>
          <h2 className="mt-2 font-display text-4xl leading-[0.95]">Pick a plan to start training.</h2>
          <p className="mt-2 text-sm text-[#f5f1e6]/70">Choose a goal below — your week, your moves, and a guided workout appear here every day.</p>
          <a href="#plans" className="mt-4 inline-block rounded-full bg-[#ffd60a] px-7 py-3 font-display text-lg tracking-widest text-black">
            CHOOSE A PLAN ↓
          </a>
        </>
      ) : steps.length === 0 ? (
        <>
          <h2 className="mt-2 font-display text-4xl leading-[0.95]">{split?.focus ?? "Rest day"}</h2>
          <p className="mt-2 text-sm text-[#f5f1e6]/70">No session in your {plan.goalLabel} plan today. Recovery is part of the plan.</p>
          <Link href={`/fitness/${plan.slug}`} className="mt-4 inline-block text-sm text-[#ffd60a] underline">See the full week →</Link>
        </>
      ) : (
        <>
          <h2 className="mt-2 font-display text-4xl leading-[0.95]">{split?.focus}</h2>
          <p className="mt-1 text-sm text-[#f5f1e6]/70">
            {plan.goalLabel} · {steps.length} moves · ~{estimateMinutes(steps)} min{doneToday ? " · done today ✓" : ""}
          </p>
          <ul className="mt-3 flex flex-col">
            {steps.slice(0, 3).map((s, i) => (
              <li key={s.exercise.id + i} className="border-l-4 border-transparent px-4 py-2 first:border-[#ffd60a] first:bg-[#ffd60a]/10">
                <span className="text-[#ffd60a]">{s.sets}×</span> {s.exercise.name}
                <span className="text-sm text-[#f5f1e6]/60"> · {s.mode === "time" ? `${s.seconds} secs` : `${s.reps} reps`}</span>
              </li>
            ))}
            {steps.length > 3 && <li className="px-4 py-1 text-sm text-[#f5f1e6]/50">+ {steps.length - 3} more</li>}
          </ul>
          <button type="button" onClick={() => setPlaying(true)} className="mt-4 w-full rounded-full bg-[#ffd60a] py-4 font-display text-xl tracking-widest text-black hover:opacity-90">
            {doneToday ? "DO IT AGAIN" : "START WORKOUT"}
          </button>
          <div className="mt-3 flex justify-between text-xs text-[#f5f1e6]/60">
            <Link href={`/fitness/${plan.slug}`} className="underline hover:text-[#ffd60a]">Full week</Link>
            <Link href="/fitness/journal" className="underline hover:text-[#ffd60a]">Journal</Link>
          </div>
        </>
      )}

      {playing && plan && (
        <WorkoutPlayer
          steps={steps}
          planSlug={plan.slug}
          day={day}
          onClose={() => {
            setPlaying(false);
            setJournal(loadJournal());
          }}
        />
      )}
    </section>
  );
}
