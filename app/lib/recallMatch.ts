/*
 * ── RECALL LOOKUP BY BARCODE (display-only, never touches a score) ────────────
 * Looks a scanned barcode up in OFFICIAL Canadian food recall notices (CFIA, via the
 * Government of Canada Recalls and Safety Alerts). Each notice page lists the exact
 * UPC(s) and lot / best-before codes of the affected products; scripts/refresh-recalls-ca.mjs
 * copies them into app/lib/data/recallsCA.json unchanged.
 *
 * WHY BARCODE-ONLY: name matching proved unsafe. Against our own product cache, 7 of 21
 * brand-and-name matches carried a DIFFERENT barcode from the one in the notice (another size or
 * flavour), e.g. Golden Island jerky, three Green Giant corn products, Hershey's Kisses.
 * Telling a shopper a different product is recalled is the exact mistake to avoid.
 *
 * Even an exact barcode match does not prove the package in hand is affected: notices are
 * lot-specific. So the UI quotes the official notice and tells the shopper to compare the codes.
 */
import raw from "./data/recallsCA.json";

export type RecallItem = { brand: string; product: string; size: string; upcs: string[]; codes: string };
export type RecallNoticeCA = {
  id: string; title: string; url: string; issue: string; class: string; updated: string; published: string; items: RecallItem[];
};

const DATA = raw as { source: string; generated: string; recalls: RecallNoticeCA[] };

/** Digits only, leading zeros stripped, so UPC-A (12), EAN-13 and GTIN-14 forms of one code compare equal. */
export function normBarcode(s: string): string {
  return s.replace(/\D/g, "").replace(/^0+/, "");
}

let INDEX: Map<string, { recall: RecallNoticeCA; item: RecallItem }[]> | null = null;
function index() {
  if (INDEX) return INDEX;
  const m = new Map<string, { recall: RecallNoticeCA; item: RecallItem }[]>();
  for (const recall of DATA.recalls) {
    for (const item of recall.items) {
      for (const u of item.upcs) {
        // Two 12-digit codes pasted together in one cell: split. Anything else is used as printed.
        const parts = u.length === 24 ? [u.slice(0, 12), u.slice(12)] : [u];
        for (const p of parts) {
          const k = normBarcode(p);
          if (k.length < 8) continue;
          const list = m.get(k) ?? [];
          list.push({ recall, item });
          m.set(k, list);
        }
      }
    }
  }
  INDEX = m;
  return m;
}

export type RecallHit = {
  title: string; url: string; issue: string; recallClass: string; published: string; updated: string;
  product: string; size: string; codes: string;
};

export function recallsForBarcode(barcode: string | null | undefined): RecallHit[] {
  const k = normBarcode(barcode ?? "");
  if (k.length < 8) return [];
  const seen = new Set<string>();
  const out: RecallHit[] = [];
  for (const { recall, item } of index().get(k) ?? []) {
    if (seen.has(recall.id)) continue;
    seen.add(recall.id);
    out.push({
      title: recall.title, url: recall.url, issue: recall.issue, recallClass: recall.class,
      published: recall.published, updated: recall.updated,
      product: [item.brand, item.product].filter(Boolean).join(" "), size: item.size, codes: item.codes,
    });
  }
  return out.sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 3);
}

export const RECALL_DATA_GENERATED = DATA.generated;
