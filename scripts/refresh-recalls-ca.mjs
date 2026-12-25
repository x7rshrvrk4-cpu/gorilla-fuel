/**
 * Refresh app/lib/data/recallsCA.json from the Government of Canada Recalls and Safety Alerts open data
 * (CFIA food recalls) plus the affected-products table on each official notice page (brand, product, size,
 * UPC, lot/best-before codes). The open-data file itself carries no UPC, so the pages are the source of truth.
 *
 *   node scripts/refresh-recalls-ca.mjs            # last 24 months, reuses pages already fetched
 *
 * Licence: Open Government Licence - Canada. Output keeps the official wording; nothing is rewritten.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const OPEN_DATA = "https://recalls-rappels.canada.ca/sites/default/files/opendata-donneesouvertes/HCRSAMOpenData.json";
const OUT = "app/lib/data/recallsCA.json";
const MONTHS = 24;
const CONCURRENCY = 4;

const clean = (h) =>
  h.replace(/<br\s*\/?>/gi, " ").replace(/<\/p>\s*<p>/gi, "; ").replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&#0?39;|&rsquo;|&apos;/g, "'")
    .replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").replace(/\s*;(\s*;)+/g, ";").replace(/\s*;\s*$/, "").trim();

function parseNotice(html) {
  const items = [];
  for (const t of html.matchAll(/<table[^>]*field_affected_products[^>]*>([\s\S]*?)<\/table>/gi)) {
    for (const tr of t[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cell = {};
      for (const td of tr[1].matchAll(/<td[^>]*data-label="([^"]+)"[^>]*>([\s\S]*?)<\/td>/gi)) cell[td[1]] = clean(td[2]);
      if (!Object.keys(cell).length) continue;
      const upcs = (cell.UPC || "").split(/[;,]|\s{2,}/).map((u) => u.replace(/\D/g, "")).filter((u) => u.length >= 8);
      // a single cell like "1 90569 10260 1" must stay ONE code, so only split on ; or ,
      const single = (cell.UPC || "").replace(/\D/g, "");
      items.push({
        brand: cell.Brand || "", product: cell.Product || "", size: cell.Size || "",
        upcs: upcs.length > 1 ? upcs : single.length >= 8 ? [single] : [],
        codes: (cell.Codes || "").slice(0, 500),
      });
    }
  }
  const pub = html.match(/Original published date:[\s\S]{0,200}?datetime="[^"]*">(\d{4}-\d{2}-\d{2})/i);
  return { items, published: pub ? pub[1] : "" };
}

async function pool(list, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { for (;;) { const k = i++; if (k >= list.length) return; await fn(list[k], k); } }));
}

async function main() {
  const prev = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : { recalls: [] };
  const known = new Map(prev.recalls.map((r) => [`${r.id}|${r.updated}`, r]));
  const res = await fetch(OPEN_DATA);
  if (!res.ok) throw new Error(`open data HTTP ${res.status}`);
  const rows = await res.json();
  const cut = new Date(); cut.setMonth(cut.getMonth() - MONTHS);
  const cutoff = cut.toISOString().slice(0, 10);
  const food = rows.filter((r) => r.Organization === "CFIA" && r["Last updated"] >= cutoff);
  console.log(`CFIA rows in last ${MONTHS} months: ${food.length}`);
  const out = []; let fetched = 0, reused = 0, failed = 0;
  await pool(food, CONCURRENCY, async (r) => {
    const key = `${r.NID}|${r["Last updated"]}`;
    if (known.has(key)) { out.push(known.get(key)); reused++; return; }
    try {
      const p = await fetch(r.URL, { headers: { "User-Agent": "GorillaFuel-recall-refresh" } });
      if (!p.ok) throw new Error(`HTTP ${p.status}`);
      const { items, published } = parseNotice(await p.text());
      out.push({ id: r.NID, title: r.Title.replace(/\s+/g, " ").trim(), url: r.URL, issue: r.Issue || "", class: r["Recall class"] || "", updated: r["Last updated"], published, items });
      fetched++;
    } catch (e) { failed++; console.warn(`  FAIL ${r.URL}: ${e.message}`); }
  });
  out.sort((a, b) => b.updated.localeCompare(a.updated) || a.id.localeCompare(b.id));
  const withUpc = out.filter((r) => r.items.some((i) => i.upcs.length)).length;
  console.log(`parsed ${out.length} recalls (${withUpc} list at least one UPC) | fetched ${fetched}, reused ${reused}, failed ${failed}`);
  // Safety guards: a changed page layout or a partial outage must never overwrite good data.
  if (failed > Math.max(5, food.length * 0.05)) throw new Error(`too many failed notice pages (${failed}); keeping existing file`);
  if (prev.recalls.length && out.length < prev.recalls.length * 0.5) throw new Error(`only ${out.length} recalls vs ${prev.recalls.length} before; keeping existing file`);
  if (fetched > 0) {
    const withItems = out.filter((r) => r.items.length).length;
    if (withItems < out.length * 0.7) throw new Error(`only ${withItems}/${out.length} notices parsed an affected-products table; page layout may have changed`);
  }
  // Unchanged data: leave the file (and its date) alone so no empty commit / redeploy happens.
  if (JSON.stringify(prev.recalls) === JSON.stringify(out)) { console.log("no change"); return; }
  writeFileSync(OUT, JSON.stringify({ source: "Government of Canada Recalls and Safety Alerts (CFIA), Open Government Licence - Canada", generated: new Date().toISOString().slice(0, 10), recalls: out }, null, 0));
  console.log("wrote " + OUT);
}
main();
