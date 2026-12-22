"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PLAN_BY_SLUG } from "../lib/plans";
import { SANS, clearJournal, fmtClock, loadJournal, streakDays, weekStart, weightHistory, type JournalSession } from "../lib/workout";

export default function JournalClient() {
  const [journal, setJournal] = useState<JournalSession[] | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setJournal(loadJournal());
  }, []);

  const sessions = useMemo(() => [...(journal ?? [])].reverse(), [journal]);
  const stats = useMemo(() => {
    const j = journal ?? [];
    const ws = weekStart(new Date()).getTime();
    return {
      total: j.length,
      week: j.filter((s) => new Date(s.at).getTime() >= ws).length,
      streak: streakDays(j),
      minutes: Math.round(j.reduce((n, s) => n + s.durationSec, 0) / 60),
    };
  }, [journal]);

  // Exercises that have at least two weighted sessions → worth a trend line.
  const trends = useMemo(() => {
    const j = journal ?? [];
    const names = new Map<string, string>();
    j.forEach((s) => s.exercises.forEach((e) => names.set(e.id, e.name)));
    return [...names]
      .map(([id, name]) => ({ id, name, pts: weightHistory(j, id) }))
      .filter((t) => t.pts.length >= 2);
  }, [journal]);

  if (journal === null) return <div className="mt-8 h-40 rounded-2xl keep-dark bg-[#0b0b09]" aria-hidden />;

  if (journal.length === 0) {
    return (
      <div className="mt-8 rounded-2xl keep-dark bg-[#0b0b09] p-6 text-[#f5f1e6]">
        <h2 className="font-display text-3xl leading-none">Nothing logged yet.</h2>
        <p className="mt-2 text-sm text-[#f5f1e6]/70">Finish a guided workout and your sets, reps and weights show up here.</p>
        <Link href="/fitness" className="mt-4 inline-block rounded-full bg-[#ffd60a] px-7 py-3 font-display text-lg tracking-widest text-black">
          GO TO TODAY&apos;S WORKOUT
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 flex flex-col gap-6 text-[#f5f1e6]" style={{ fontFamily: SANS }}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Sessions", stats.total],
          ["This week", stats.week],
          ["Day streak", stats.streak],
          ["Minutes", stats.minutes],
        ].map(([label, v]) => (
          <div key={label} className="rounded-2xl keep-dark bg-[#0b0b09] py-5 text-center">
            <p className="font-display text-5xl leading-none tabular-nums text-[#ffd60a]">{v}</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-[#f5f1e6]/60">{label}</p>
          </div>
        ))}
      </div>

      {trends.length > 0 && (
        <section className="rounded-2xl keep-dark bg-[#0b0b09] p-5">
          <p className="font-display text-sm tracking-[0.3em] text-[#ffd60a]">WEIGHT PROGRESS</p>
          <p className="mt-1 text-xs text-[#f5f1e6]/60">Heaviest weight you logged per session.</p>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {trends.map((t) => (
              <Trend key={t.id} name={t.name} pts={t.pts} unit={journal.find((s) => s.exercises.some((e) => e.id === t.id))?.unit ?? "lb"} />
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <p className="font-display text-sm tracking-[0.3em] text-muted">HISTORY</p>
        {sessions.map((s) => (
          <details key={s.at} className="rounded-2xl keep-dark bg-[#0b0b09] px-5 py-4">
            <summary className="flex cursor-pointer list-none items-baseline justify-between gap-3">
              <span>
                <span className="font-display text-2xl leading-none">{s.day}</span>
                <span className="ml-2 text-xs text-[#f5f1e6]/60">
                  {new Date(s.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })} · {PLAN_BY_SLUG[s.planSlug]?.goalLabel ?? s.planSlug}
                </span>
              </span>
              <span className="font-display text-sm tracking-widest text-[#ffd60a]">{fmtClock(s.durationSec)}</span>
            </summary>
            <ul className="mt-3 flex flex-col gap-2">
              {s.exercises.map((e) => (
                <li key={e.id} className="text-sm">
                  <span>{e.name}</span>
                  <span className="block text-[#f5f1e6]/60">
                    {e.sets.map((x) => (x.seconds ? `${x.seconds}s` : `${x.reps ?? "–"}${x.weight ? ` × ${x.weight}${s.unit ?? "lb"}` : ""}`)).join("  ·  ")}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </section>

      <button
        type="button"
        onClick={() => {
          if (window.confirm("Delete your whole journal from this device? This can't be undone.")) {
            clearJournal();
            setJournal([]);
          }
        }}
        className="self-start text-xs text-muted underline hover:text-gold"
      >
        Clear journal on this device
      </button>
    </div>
  );
}

/** Tiny line chart: one scale places the line, the dots and the min/max labels. */
function Trend({ name, pts, unit }: { name: string; pts: { at: string; weight: number }[]; unit: string }) {
  const W = 260, H = 90, PX = 8, PY = 12;
  const ws = pts.map((p) => p.weight);
  const lo = Math.min(...ws), hi = Math.max(...ws);
  const span = hi - lo || 1;
  const x = (i: number) => PX + (i * (W - 2 * PX)) / (pts.length - 1);
  const y = (w: number) => H - PY - ((w - lo) / span) * (H - 2 * PY);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.weight).toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1].weight, first = pts[0].weight;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm">{name}</p>
        <p className="font-display text-lg tabular-nums text-[#ffd60a]">
          {last}{unit} <span className="text-xs text-[#f5f1e6]/60">{last >= first ? "+" : ""}{Math.round((last - first) * 10) / 10}</span>
        </p>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 w-full" role="img" aria-label={`${name} weight from ${first} to ${last} ${unit}`}>
        <path d={d} fill="none" stroke="#ffd60a" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p, i) => (
          <circle key={p.at} cx={x(i)} cy={y(p.weight)} r={i === pts.length - 1 ? 4.5 : 2.5} fill="#ffd60a" />
        ))}
      </svg>
    </div>
  );
}
