import type { Metadata } from "next";
import Link from "next/link";
import raw from "../lib/data/recallsCA.json";
import type { RecallNoticeCA } from "../lib/recallMatch";
import JsonLd, { breadcrumbLd } from "../components/JsonLd";

export const metadata: Metadata = {
  title: "Recent Canadian Food Recalls (CFIA) — Gorilla Fuel",
  description:
    "Current Canadian food recalls from the Canadian Food Inspection Agency, updated weekly, with the barcode and lot codes from each official notice. Scan a product to check its barcode.",
  alternates: { canonical: "/recalls" },
};

// The page shows a rolling window, so refresh the cut-off daily.
export const revalidate = 86400;

const WINDOW_DAYS = 120;
const DATA = raw as unknown as { generated: string; recalls: RecallNoticeCA[] };

const linkCls = "text-gold underline decoration-gold-dim underline-offset-4 hover:text-gold/80";

const dateOf = (r: RecallNoticeCA) => r.published || r.updated;
const monthLabel = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("en-CA", { month: "long", year: "numeric", timeZone: "UTC" });

export default function RecallsPage() {
  const cut = new Date();
  cut.setDate(cut.getDate() - WINDOW_DAYS);
  const cutoff = cut.toISOString().slice(0, 10);
  const recent = DATA.recalls.filter((r) => dateOf(r) >= cutoff).sort((a, b) => dateOf(b).localeCompare(dateOf(a)));

  const groups = new Map<string, RecallNoticeCA[]>();
  for (const r of recent) {
    const k = monthLabel(dateOf(r));
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }

  return (
    <>
      <JsonLd data={breadcrumbLd([["Home", "/"], ["Food recalls", "/recalls"]])} />
      <div className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
        <p className="font-display text-sm tracking-[0.3em] text-gold">FOOD RECALLS</p>
        <h1 className="mt-3 font-display text-5xl leading-[0.95] text-foreground sm:text-6xl">
          Recent Canadian <span className="text-gold">Food Recalls</span>
        </h1>

        <div className="mt-8 space-y-4 text-base leading-relaxed text-muted">
          <p>
            {recent.length} recall notices from the Canadian Food Inspection Agency in the last {WINDOW_DAYS} days, copied from the
            official notices. Each entry links to the notice itself, which is the source of truth.
          </p>
          <p className="text-sm">
            A recall covers only the lot or best-before codes printed in its notice. Having the same product does not mean your package
            is affected, so compare the codes. Follow the instructions in the official notice.{" "}
            <Link href="/scan" className={linkCls}>
              Scan a barcode
            </Link>{" "}
            and we will tell you if a notice lists it.
          </p>
        </div>

        {recent.length === 0 && <p className="mt-10 text-sm text-muted">No notices in this period.</p>}

        {[...groups.entries()].map(([month, list]) => (
          <section key={month} className="mt-10">
            <h2 className="font-display text-sm uppercase tracking-[0.25em] text-gold">{month}</h2>
            <ul className="mt-4 space-y-3">
              {list.map((r) => (
                <li key={r.id} className="rounded-sm border border-line bg-surface p-4">
                  <p className="text-base font-medium text-foreground">{r.title}</p>
                  <p className="mt-1 text-xs text-muted">
                    {[r.class, r.issue && `Reason: ${r.issue}`, dateOf(r) && `Notice published ${dateOf(r)}`].filter(Boolean).join(" · ")}
                  </p>
                  {r.items.some((i) => i.upcs.length) && (
                    <details className="mt-2 text-xs text-muted">
                      <summary className="cursor-pointer text-foreground/80">Products and codes in the notice</summary>
                      <ul className="mt-2 space-y-2">
                        {r.items
                          .filter((i) => i.upcs.length || i.product)
                          .map((i, k) => (
                            <li key={k}>
                              <span className="text-foreground/90">{[i.brand, i.product, i.size].filter(Boolean).join(" · ")}</span>
                              {i.upcs.length > 0 && <span> — barcode {i.upcs.join(", ")}</span>}
                              {i.codes && <span className="block text-muted/90">Codes: {i.codes}</span>}
                            </li>
                          ))}
                      </ul>
                    </details>
                  )}
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className={`mt-2 inline-block text-xs ${linkCls}`}>
                    Read the official notice →
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <p className="mt-12 text-xs leading-relaxed text-muted/80">
          Source: Canadian Food Inspection Agency, via the Government of Canada Recalls and Safety Alerts. Contains information licensed
          under the{" "}
          <a href="https://open.canada.ca/en/open-government-licence-canada" target="_blank" rel="noopener noreferrer" className={linkCls}>
            Open Government Licence – Canada
          </a>
          . Gorilla Fuel is not affiliated with and is not endorsed by the Government of Canada. Data refreshed weekly (last refresh{" "}
          {DATA.generated}); older notices and complete records are on the{" "}
          <a href="https://recalls-rappels.canada.ca/en" target="_blank" rel="noopener noreferrer" className={linkCls}>
            official recalls site
          </a>
          . Recalls never change a Gorilla score.
        </p>
      </div>
    </>
  );
}
