"use client";

import { useEffect, useState } from "react";
import type { RecallsResponse } from "../../api/recalls/route";

type State = { phase: "idle" | "error" } | ({ phase: "loaded" } & RecallsResponse);

/*
 * Display-only. Shows an official recall notice ONLY when the scanned barcode is listed in it
 * (Canada: CFIA notice UPC table; US: openFDA description contains the barcode). It quotes the
 * agency's own wording, never changes a score, and never says the package in hand is recalled:
 * notices are lot-specific, so the shopper is told to compare the printed codes.
 */
export default function RecallBanner({ barcode, brand }: { barcode?: string; brand?: string }) {
  const [state, setState] = useState<State>({ phase: "idle" });

  useEffect(() => {
    if (!barcode) return;
    let cancelled = false;
    const url = new URL("/api/recalls", window.location.origin);
    url.searchParams.set("barcode", barcode);
    if (brand) url.searchParams.set("brand", brand);

    fetch(url.toString())
      .then((res) => res.json())
      .then((data: Partial<RecallsResponse>) => {
        if (!cancelled) setState({ phase: "loaded", ca: data.ca ?? [], recalls: data.recalls ?? [] });
      })
      .catch(() => {
        if (!cancelled) setState({ phase: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [barcode, brand]);

  if (state.phase !== "loaded" || (state.ca.length === 0 && state.recalls.length === 0)) return null;

  return (
    <div className="border-b border-red-500/40 bg-red-500/10 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-xl text-red-400" aria-hidden>
          ⚠
        </span>
        <div>
          {state.ca.length > 0 && (
            <>
              <h3 className="font-display text-lg tracking-wide text-red-400">A Government of Canada recall notice lists this barcode</h3>
              <p className="mt-1 text-xs text-red-200/80">
                A Canadian Food Inspection Agency notice names this product&apos;s barcode. Recalls cover only the lot or best-before codes printed in the
                notice, so compare them with your package and follow the official instructions.
              </p>
              <ul className="mt-3 space-y-2">
                {state.ca.map((r) => (
                  <li key={r.url} className="rounded-sm border border-red-500/30 bg-background/30 p-3 text-xs text-foreground/80">
                    <p className="font-medium text-foreground">{r.title}</p>
                    <p className="mt-1 text-[11px] text-foreground/60">
                      {[r.recallClass, r.size && `Size ${r.size}`, r.published && `Notice published ${r.published}`].filter(Boolean).join(" · ")}
                    </p>
                    {r.codes && <p className="mt-1 text-foreground/70">Codes in the notice: {r.codes}</p>}
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block text-red-300 underline decoration-red-500/40 underline-offset-4 hover:text-red-200"
                    >
                      Read the official notice →
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[11px] text-foreground/50">
                Source: Canadian Food Inspection Agency, via the Government of Canada Recalls and Safety Alerts. Contains information licensed under the Open
                Government Licence – Canada. Recalls do not change a Gorilla score.
              </p>
            </>
          )}

          {state.recalls.length > 0 && (
            <div className={state.ca.length > 0 ? "mt-5" : ""}>
              <h3 className="font-display text-lg tracking-wide text-red-400">A US FDA enforcement report lists this barcode</h3>
              <p className="mt-1 text-xs text-red-200/80">
                openFDA lists an ongoing enforcement action whose description includes this product&apos;s barcode. It may cover only certain lots, so check the
                details with the FDA.
              </p>
              <ul className="mt-3 space-y-2">
                {state.recalls.map((r, i) => (
                  <li key={i} className="rounded-sm border border-red-500/30 bg-background/30 p-3 text-xs text-foreground/80">
                    <p className="font-medium text-foreground">{r.productDescription || "Unnamed product"}</p>
                    {r.reason && <p className="mt-1 text-foreground/70">Reason: {r.reason}</p>}
                    <p className="mt-1 text-[11px] text-foreground/50">
                      {[r.classification, r.status, r.recallInitiationDate].filter(Boolean).join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
              <a
                href="https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts"
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-block text-xs text-red-300 underline decoration-red-500/40 underline-offset-4 hover:text-red-200"
              >
                FDA recalls and safety alerts →
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
