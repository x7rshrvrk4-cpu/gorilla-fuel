import type { Metadata } from "next";
import Link from "next/link";
import JournalClient from "./JournalClient";

export const metadata: Metadata = {
  title: "Workout Journal — Gorilla Fuel",
  description: "Your logged sets, reps and weights over time. Stored only on your device.",
  alternates: { canonical: "/fitness/journal" },
};

export default function JournalPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
      <div>
        <Link href="/fitness" className="font-display text-xs tracking-[0.25em] text-muted transition-colors hover:text-gold">
          ← FITNESS
        </Link>
      </div>
      <p className="mt-6 font-display text-sm tracking-[0.3em] text-gold">GORILLA FITNESS</p>
      <h1 className="mt-3 font-display text-4xl leading-[0.95] text-foreground sm:text-5xl">Your journal</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
        Every set you log in a guided workout lands here. It lives only in this browser — nothing is uploaded, and clearing
        your browser data clears it.
      </p>
      <JournalClient />
    </div>
  );
}
