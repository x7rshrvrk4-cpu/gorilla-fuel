"use client";

// Full-screen guided workout: one move at a time, a big clock, a progress bar,
// rest timers and a one-tap journal. Always dark (it's a "mode", like a camera).
//
// MUSIC: the player plays no audio of its own, so whatever the user has running in
// Spotify / Apple Music keeps playing underneath. Cues are visual (+ vibration where
// the browser supports it) so we never duck or interrupt their music.
//
// MOTION: if a filmed clip exists in exerciseVideos.ts it plays (muted, looping);
// otherwise the move's two library photos alternate as a simple motion cue.

import { useEffect, useReducer, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { EXERCISE_VIDEOS } from "../lib/exerciseVideos";
import {
  REST_SECONDS,
  SANS,
  fmtClock,
  saveSession,
  type LoggedExercise,
  type LoggedSet,
  type Step,
} from "../lib/workout";
import type { PlanSlug } from "../lib/plans";

type Phase = "work" | "rest" | "done";
type State = {
  idx: number;
  set: number;
  phase: Phase;
  paused: boolean;
  elapsedMs: number;
  remainingMs: number;
  logs: LoggedExercise[];
};
type Action =
  | { type: "tick"; dt: number }
  | { type: "log"; set: LoggedSet }
  | { type: "skipRest" }
  | { type: "skipMove" }
  | { type: "pause" };

const LIME = "#ffd60a"; // gold for the dark player (not #ffd60a: the light theme rewrites that literal)

export default function WorkoutPlayer({
  steps,
  planSlug,
  day,
  onClose,
}: {
  steps: Step[];
  planSlug: PlanSlug;
  day: string;
  onClose: () => void;
}) {
  const workMs = (i: number) => (steps[i]?.mode === "time" ? steps[i].seconds * 1000 : 0);

  const [state, dispatch] = useReducer(
    (s: State, a: Action): State => {
      if (s.phase === "done") return s;
      const completeSet = (logged: LoggedSet | null): State => {
        const logs = s.logs.map((l) => ({ ...l, sets: [...l.sets] }));
        if (logged) {
          const ex = steps[s.idx].exercise;
          let entry = logs.find((l) => l.id === ex.id);
          if (!entry) {
            entry = { id: ex.id, name: ex.name, sets: [] };
            logs.push(entry);
          }
          entry.sets.push(logged);
        }
        const moreSets = s.set + 1 < steps[s.idx].sets;
        if (moreSets) return { ...s, logs, phase: "rest", set: s.set + 1, remainingMs: REST_SECONDS * 1000 };
        if (s.idx + 1 < steps.length) {
          return { ...s, logs, phase: "rest", idx: s.idx + 1, set: 0, remainingMs: REST_SECONDS * 1000 };
        }
        return { ...s, logs, phase: "done", remainingMs: 0 };
      };
      switch (a.type) {
        case "pause":
          return { ...s, paused: !s.paused };
        case "tick": {
          if (s.paused) return s;
          const next = { ...s, elapsedMs: s.elapsedMs + a.dt };
          if (s.phase === "rest") {
            const rem = s.remainingMs - a.dt;
            return rem > 0 ? { ...next, remainingMs: rem } : { ...next, phase: "work", remainingMs: workMs(s.idx) };
          }
          if (steps[s.idx].mode === "time") {
            const rem = s.remainingMs - a.dt;
            if (rem > 0) return { ...next, remainingMs: rem };
            return { ...completeSet({ seconds: steps[s.idx].seconds }), elapsedMs: next.elapsedMs, paused: s.paused };
          }
          return next;
        }
        case "log":
          return completeSet(a.set);
        case "skipRest":
          return s.phase === "rest" ? { ...s, phase: "work", remainingMs: workMs(s.idx) } : s;
        case "skipMove": {
          if (s.idx + 1 >= steps.length) return { ...s, phase: "done", remainingMs: 0 };
          return { ...s, phase: "work", idx: s.idx + 1, set: 0, remainingMs: workMs(s.idx + 1) };
        }
      }
    },
    undefined,
    (): State => ({
      idx: 0,
      set: 0,
      phase: "work",
      paused: false,
      elapsedMs: 0,
      remainingMs: workMs(0),
      logs: [],
    }),
  );

  // Wall-clock ticker: uses real elapsed time so it stays right if the tab was
  // throttled while the user was in their music app.
  useEffect(() => {
    let last = Date.now();
    const t = window.setInterval(() => {
      const now = Date.now();
      dispatch({ type: "tick", dt: now - last });
      last = now;
    }, 250);
    return () => window.clearInterval(t);
  }, []);

  // Keep the screen on during a workout (best effort — not every browser has it).
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> };
    };
    nav.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => {
      lock?.release().catch(() => {});
    };
  }, []);

  // Haptic nudge on each phase / move change (Android; iOS Safari ignores it).
  const cueKey = `${state.phase}-${state.idx}-${state.set}`;
  useEffect(() => {
    navigator.vibrate?.(state.phase === "done" ? [120, 60, 120] : 60);
  }, [cueKey, state.phase]);

  // Save the finished session exactly once.
  const saved = useRef(false);
  useEffect(() => {
    if (state.phase !== "done" || saved.current) return;
    saved.current = true;
    if (state.logs.length === 0) return;
    let unit: "lb" | "kg" = "lb";
    try {
      unit = window.localStorage.getItem("gf-fit-unit") === "kg" ? "kg" : "lb";
    } catch {
      /* default lb */
    }
    saveSession({
      at: new Date().toISOString(),
      planSlug,
      day,
      durationSec: Math.round(state.elapsedMs / 1000),
      unit,
      exercises: state.logs,
    });
  }, [state.phase, state.logs, state.elapsedMs, planSlug, day]);

  const totalSets = steps.reduce((n, s) => n + s.sets, 0);
  const doneSets = steps.slice(0, state.idx).reduce((n, s) => n + s.sets, 0) + state.set;
  const pct = state.phase === "done" ? 100 : Math.round((doneSets / totalSets) * 100);
  const step = steps[state.idx];

  function close() {
    if (state.phase !== "done" && state.elapsedMs > 30_000 && !window.confirm("End this workout? Logged sets are not saved until you finish.")) {
      return;
    }
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${day} workout`}
      className="keep-dark fixed inset-0 z-[100] overflow-y-auto bg-[#0b0b09] text-[#f5f1e6]"
      style={{ fontFamily: SANS }}
    >
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col px-5 pb-8 pt-5">
        {/* Top bar: clock · percent · controls */}
        <div className="flex items-center justify-between gap-3">
          <p className="font-display text-4xl leading-none tracking-wide tabular-nums">
            {fmtClock(state.elapsedMs / 1000)} <span className="text-[#f5f1e6]/50">·</span> {pct}%
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => dispatch({ type: "pause" })}
              disabled={state.phase === "done"}
              className="rounded-full bg-white/10 px-4 py-2 font-display text-sm tracking-widest disabled:opacity-30"
            >
              {state.paused ? "RESUME" : "PAUSE"}
            </button>
            <button
              type="button"
              onClick={close}
              aria-label="Close workout"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-lg"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Segmented progress: one bar per move */}
        <div className="mt-4 flex gap-1.5" aria-hidden>
          {steps.map((s, i) => {
            const fill =
              state.phase === "done" || i < state.idx ? 1 : i === state.idx ? state.set / s.sets : 0;
            return (
              <div key={s.exercise.id + i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full" style={{ width: `${fill * 100}%`, background: LIME }} />
              </div>
            );
          })}
        </div>

        {state.phase === "done" ? (
          <Summary steps={steps} state={state} onClose={onClose} />
        ) : (
          <>
            <p className="mt-6 font-display text-sm tracking-[0.3em]" style={{ color: LIME }}>
              {state.phase === "rest" ? "REST" : `MOVE ${state.idx + 1} OF ${steps.length}`}
            </p>
            <h2 className="mt-1 font-display text-4xl leading-[0.95]">
              {state.phase === "rest" ? "Catch your breath" : step.exercise.name}
            </h2>

            {/* Demo: clip if we have one, otherwise the two library photos alternating */}
            {state.phase === "work" && <Demo exerciseId={step.exercise.id} images={step.exercise.images} name={step.exercise.name} />}
            {state.phase === "rest" && (
              <p className="mt-3 text-sm text-[#f5f1e6]/70">
                Up next: <span className="text-[#f5f1e6]">{step.exercise.name}</span> · set {state.set + 1} of {step.sets}
              </p>
            )}

            {/* The big clock / set counter */}
            <div className="mt-5 flex items-end justify-between gap-4">
              {state.phase === "rest" || step.mode === "time" ? (
                <p className="font-display text-[88px] leading-[0.85] tabular-nums">{fmtClock(Math.ceil(state.remainingMs / 1000))}</p>
              ) : (
                <p className="font-display text-[88px] leading-[0.85] tabular-nums">
                  {state.set + 1}
                  <span className="text-4xl text-[#f5f1e6]/50"> / {step.sets}</span>
                </p>
              )}
              {state.phase === "rest" ? (
                <button
                  type="button"
                  onClick={() => dispatch({ type: "skipRest" })}
                  className="rounded-full bg-white/10 px-5 py-3 font-display text-sm tracking-widest"
                >
                  SKIP REST
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => dispatch({ type: "skipMove" })}
                  className="rounded-full bg-white/10 px-5 py-3 font-display text-sm tracking-widest"
                >
                  SKIP MOVE
                </button>
              )}
            </div>
            <p className="mt-2 text-sm text-[#f5f1e6]/70">
              {state.phase === "rest"
                ? `${REST_SECONDS} second rest`
                : step.mode === "time"
                  ? `Hold for ${step.seconds} seconds · set ${state.set + 1} of ${step.sets}`
                  : `Set ${state.set + 1} of ${step.sets} · aim for ${step.reps} reps`}
            </p>

            {state.phase === "work" && step.mode === "reps" && (
              <LogCard key={`${state.idx}-${state.set}`} repsHint={step.reps} onLog={(set) => dispatch({ type: "log", set })} />
            )}

            {/* The session list: current move highlighted */}
            <ul className="mt-6 flex flex-col">
              {steps.map((s, i) => {
                const current = i === state.idx;
                const done = i < state.idx;
                return (
                  <li
                    key={s.exercise.id + i}
                    className={`border-l-4 px-4 py-3 ${current ? "bg-[#ffd60a]/10" : "border-transparent"}`}
                    style={current ? { borderColor: LIME } : undefined}
                  >
                    <p className={`text-lg ${done ? "text-[#f5f1e6]/40 line-through" : ""}`}>
                      <span style={{ color: LIME }}>{s.sets}×</span> {s.exercise.name}
                    </p>
                    <p className="text-sm text-[#f5f1e6]/60">{s.mode === "time" ? `${s.seconds} secs` : `${s.reps} reps`}</p>
                  </li>
                );
              })}
            </ul>

            <p className="mt-6 text-center text-xs leading-relaxed text-[#f5f1e6]/50">
              No sound from us — your own music keeps playing. Move with control; stop if anything hurts.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

/** Looping clip if one exists, else the move's photos flipping like a two-frame animation. */
function Demo({ exerciseId, images, name }: { exerciseId: string; images: string[]; name: string }) {
  const [frame, setFrame] = useState(0);
  const video = EXERCISE_VIDEOS[exerciseId];
  useEffect(() => {
    if (video || images.length < 2) return;
    const t = window.setInterval(() => setFrame((f) => (f + 1) % images.length), 900);
    return () => window.clearInterval(t);
  }, [video, images.length]);

  return (
    <div className="relative mt-4 aspect-[4/3] w-full overflow-hidden rounded-2xl bg-white">
      {video ? (
        <video
          src={video.src}
          poster={video.poster}
          autoPlay
          loop
          muted
          playsInline
          className="h-full w-full object-cover"
          aria-label={`${name} demonstration`}
        />
      ) : images.length > 0 ? (
        <Image src={images[frame % images.length]} alt={name} fill unoptimized className="object-cover" />
      ) : null}
    </div>
  );
}

/** "Journal · Track results" — reps + weight for the set you just did. */
function LogCard({ repsHint, onLog }: { repsHint: string; onLog: (s: LoggedSet) => void }) {
  const hintTop = parseInt(repsHint.split("–").pop() ?? "10", 10) || 10;
  const [reps, setReps] = useState(String(hintTop));
  const [weight, setWeight] = useState("");
  const [unit, setUnit] = useState<"lb" | "kg">(() => {
    try {
      return window.localStorage.getItem("gf-fit-unit") === "kg" ? "kg" : "lb";
    } catch {
      return "lb";
    }
  });

  function flipUnit() {
    const next = unit === "lb" ? "kg" : "lb";
    setUnit(next);
    try {
      window.localStorage.setItem("gf-fit-unit", next);
    } catch {
      /* ignore */
    }
  }
  const field =
    "w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-center font-display text-2xl tracking-wide text-[#f5f1e6] focus:outline-none focus:ring-2 focus:ring-[#ffd60a]";

  return (
    <div className="mt-5 rounded-2xl bg-white/[0.07] p-4">
      <div className="flex items-center justify-between">
        <p className="font-display text-sm tracking-[0.25em]">JOURNAL</p>
        <button type="button" onClick={flipUnit} className="text-xs underline" style={{ color: LIME }}>
          Weight in {unit} — switch
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="text-[10px] uppercase tracking-[0.2em] text-[#f5f1e6]/60">
          Reps
          <input id="wk-reps" type="number" inputMode="numeric" min="0" value={reps} onChange={(e) => setReps(e.target.value)} className={`mt-1 ${field}`} />
        </label>
        <label className="text-[10px] uppercase tracking-[0.2em] text-[#f5f1e6]/60">
          Weight ({unit}) · optional
          <input id="wk-weight" type="number" inputMode="decimal" min="0" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="body" className={`mt-1 ${field}`} />
        </label>
      </div>
      <button
        type="button"
        onClick={() => {
          const r = parseInt(reps, 10);
          const w = parseFloat(weight);
          onLog({ reps: Number.isFinite(r) && r >= 0 ? r : undefined, weight: Number.isFinite(w) && w > 0 ? w : undefined });
        }}
        className="mt-4 w-full rounded-full py-4 font-display text-xl tracking-widest text-black"
        style={{ background: LIME }}
      >
        DONE SET
      </button>
    </div>
  );
}

function Summary({ steps, state, onClose }: { steps: Step[]; state: State; onClose: () => void }) {
  const setsDone = state.logs.reduce((n, l) => n + l.sets.length, 0);
  const volume = state.logs.reduce(
    (n, l) => n + l.sets.reduce((m, s) => m + (s.reps ?? 0) * (s.weight ?? 0), 0),
    0,
  );
  return (
    <div className="mt-8 flex flex-1 flex-col">
      <p className="font-display text-sm tracking-[0.3em]" style={{ color: LIME }}>WORKOUT COMPLETE</p>
      <h2 className="mt-1 font-display text-6xl leading-[0.9]">Nice work.</h2>
      <div className="mt-6 grid grid-cols-3 gap-3 text-center">
        <Stat label="Time" value={fmtClock(state.elapsedMs / 1000)} />
        <Stat label="Sets" value={`${setsDone}`} />
        <Stat label="Moves" value={`${steps.length}`} />
      </div>
      {volume > 0 && (
        <p className="mt-4 text-sm text-[#f5f1e6]/70">Total weight moved: {Math.round(volume).toLocaleString()} (reps × weight).</p>
      )}
      <ul className="mt-5 flex flex-col gap-2">
        {state.logs.map((l) => (
          <li key={l.id} className="rounded-xl bg-white/[0.07] px-4 py-3">
            <p className="text-base">{l.name}</p>
            <p className="text-sm text-[#f5f1e6]/60">
              {l.sets.map((s) => (s.seconds ? `${s.seconds}s` : `${s.reps ?? "–"}${s.weight ? `×${s.weight}` : ""}`)).join("  ·  ")}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-[#f5f1e6]/50">Saved to your journal on this device only.</p>
      <div className="mt-auto flex flex-col gap-3 pt-8">
        <Link
          href="/fitness/journal"
          className="rounded-full py-4 text-center font-display text-xl tracking-widest text-black"
          style={{ background: LIME }}
          onClick={onClose}
        >
          OPEN JOURNAL
        </Link>
        <button type="button" onClick={onClose} className="rounded-full bg-white/10 py-4 font-display text-lg tracking-widest">
          DONE
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/[0.07] py-4">
      <p className="font-display text-4xl leading-none tabular-nums">{value}</p>
      <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-[#f5f1e6]/60">{label}</p>
    </div>
  );
}
