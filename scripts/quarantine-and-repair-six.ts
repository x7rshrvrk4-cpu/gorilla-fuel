/**
 * Four rows acted on (of six flagged; Belsoy 0674491111776 and CanMar 0871329005010 left capped, no verified label) for physically-impossible nutrition data (review of 2026-12-24).
 *   QUARANTINE (2): junk records, not real food. nutrition_data emptied, gorilla_score + score_grade nulled.
 *   REPAIR (2): drop ONLY the impossible fields (never invent values); the Fuel whey also gets the values
 *               printed on the retailer-shown label panel. Re-scored with the live scorer.
 *
 *   npx tsx scripts/quarantine-and-repair-six.ts           # DRY-RUN (default)
 *   npx tsx scripts/quarantine-and-repair-six.ts --write   # needs SUPABASE_SERVICE_ROLE_KEY
 * Writes ONLY nutrition_data, gorilla_score, score_grade, scored_at, algorithm_version. NEVER product_name.
 * Originals are printed (and saved to scripts/_six-backup.json on --write) so any row can be restored.
 */
import { config } from "dotenv";
config({ path: ".env.local", override: true });
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { computeScore, type Nutriments } from "../app/scan/lib/scoring";
import { applyScoringGate } from "../app/scan/lib/curatedScores";
import { ALGO_VERSION } from "../app/scan/lib/productClassify";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SVC = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const KEY = SVC || (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "");
const DRY = !process.argv.includes("--write");
if (!URL || !KEY) { console.error("Missing Supabase env"); process.exit(1); }
if (!DRY && !SVC) { console.error("--write needs SUPABASE_SERVICE_ROLE_KEY"); process.exit(1); }
const headers = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", Prefer: "return=minimal" };
const BATCH_ID = randomUUID();

type Plan =
  | { kind: "quarantine"; barcode: string; expectName: string; reason: string }
  | { kind: "repair"; barcode: string; expectName: string; reason: string; drop: string[]; set?: Record<string, number>; source?: string };

const PLANS: Plan[] = [
  { kind: "quarantine", barcode: "08041902", expectName: "zeszyt", reason: "junk record: Polish notebook brand, serving field 'olej palmowy', protein 100,000 g/100 g" },
  { kind: "quarantine", barcode: "0060383164201", expectName: "cheese twist", reason: "junk record: no brand, 26,000 kcal and 200 g protein per 100 g" },
  { kind: "repair", barcode: "0060383860479", expectName: "Peanut Butter",
    reason: "cache held a stale copy (protein 177.8 g, sugar 44.4 g per 100 g); Open Food Facts now carries this barcode's package panel per 15 g: 100 kcal, fat 8 g, sat 1.5 g, carb 3 g, fibre 1 g, sugar 1 g, protein 4 g, sodium 0 (= per 100 g below)",
    drop: [],
    set: { "energy-kcal_100g": 667, fat_100g: 53.3, "saturated-fat_100g": 10, carbohydrates_100g: 20, fiber_100g: 6.7, sugars_100g: 6.7, proteins_100g: 26.7, salt_100g: 0 },
    source: "https://world.openfoodfacts.org/product/0060383860479 (read 2026-12-24)" },
  { kind: "repair", barcode: "0699097755865", expectName: "FUEL GRASS-FED WHEY",
    reason: "stored kcal 875 and protein 150 g per 100 g are impossible for a 40 g scoop; label panel (Vitacost / Price Plow): 1 scoop 40 g = 140 kcal, fat 4 g, sat fat 3 g, sodium 23 mg. Protein grams not found on any listing, so protein dropped, not guessed",
    drop: ["proteins_100g", "carbohydrates_100g", "sugars_100g", "fiber_100g"],
    set: { "energy-kcal_100g": 350, fat_100g: 10, "saturated-fat_100g": 7.5, salt_100g: 0.14 },
    source: "https://www.vitacost.com/products/perfect-sports-ultra-fuel-grass-fed-whey-protein-vanilla-ice-cream-4-lb-1-82-kg-120105 ; https://www.priceplow.com/perfect-sports/fuel-grass-fed-whey-protein" },
];

type Row = {
  barcode: string; product_name: string | null; brand: string | null; categories: string | null;
  labels_tags: string[] | null; ingredients_text: string | null; nutrition_data: Record<string, unknown> | null;
  nova_group: number | null; serving_size: string | null; gorilla_score: number | null; score_grade: string | null; is_curated: boolean | null;
};
const SELECT = "barcode,product_name,brand,categories,labels_tags,ingredients_text,nutrition_data,nova_group,serving_size,gorilla_score,score_grade,is_curated";
const band = (s: number | null) => (s == null ? "Unscored" : s >= 85 ? "Excellent 85-100" : s >= 65 ? "Good 65-84" : s >= 40 ? "Moderate 40-64" : "Poor 0-39");

function rescore(row: Row, nutrition: Nutriments) {
  let cats: string[] = []; try { cats = JSON.parse(row.categories ?? "[]"); } catch { /* */ }
  const base = computeScore(nutrition, row.ingredients_text, {
    servingSize: row.serving_size, novaGroup: row.nova_group ?? undefined, labelsTags: row.labels_tags ?? undefined,
    categoriesTags: cats, productName: row.product_name ?? "", brand: row.brand ?? null,
  } as never);
  const g = applyScoringGate(base.finalScore, {
    barcode: row.barcode, productName: row.product_name ?? "", brand: row.brand, ingredientsText: row.ingredients_text,
    categoriesTags: cats, novaGroup: row.nova_group ?? base.novaGroup, nutriments: nutrition as Parameters<typeof applyScoringGate>[1]["nutriments"],
  });
  return { score: g.score, grade: g.grade };
}

async function main() {
  console.log(`Quarantine + repair of six rows — ${DRY ? "DRY-RUN" : "WRITE"} | algo ${ALGO_VERSION} | batch ${BATCH_ID}\n`);
  const backup: Row[] = [];
  const before: Record<string, number> = {}, after: Record<string, number> = {};
  const bump = (m: Record<string, number>, k: string) => { m[k] = (m[k] ?? 0) + 1; };
  let wrote = 0;
  for (const plan of PLANS) {
    const r = await fetch(`${URL}/rest/v1/gorilla_product_cache?select=${SELECT}&barcode=eq.${encodeURIComponent(plan.barcode)}`, { headers });
    const row = ((await r.json()) as Row[])[0];
    if (!row) { console.log(`MISSING ${plan.barcode}`); continue; }
    if (row.is_curated) { console.log(`SKIP curated ${plan.barcode}`); continue; }
    if (!(row.product_name ?? "").toLowerCase().startsWith(plan.expectName.toLowerCase())) { console.log(`SKIP name mismatch ${plan.barcode}: ${row.product_name}`); continue; }
    backup.push(row);
    let nutrition: Record<string, unknown>; let score: number | null; let grade: string | null;
    if (plan.kind === "quarantine") { nutrition = {}; score = null; grade = null; }
    else {
      nutrition = { ...(row.nutrition_data ?? {}), ...(plan.set ?? {}) };
      for (const k of plan.drop) delete nutrition[k];
      const s = rescore(row, nutrition as Nutriments); score = s.score; grade = s.grade;
    }
    bump(before, band(row.gorilla_score)); bump(after, band(score));
    console.log(`${plan.kind.toUpperCase()} | ${row.product_name} | ${row.brand} | ${row.barcode}`);
    console.log(`  why    : ${plan.reason}`);
    if (plan.kind === "repair" && plan.source) console.log(`  source : ${plan.source}`);
    console.log(`  before : ${JSON.stringify(row.nutrition_data)}  score ${row.gorilla_score} (${row.score_grade})`);
    console.log(`  after  : ${JSON.stringify(nutrition)}  score ${score ?? "null"} (${grade ?? "unscored"})\n`);
    if (!DRY) {
      const p = await fetch(`${URL}/rest/v1/gorilla_product_cache?barcode=eq.${encodeURIComponent(row.barcode)}`, {
        method: "PATCH", headers,
        body: JSON.stringify({ nutrition_data: nutrition, gorilla_score: score, score_grade: grade, scored_at: new Date().toISOString(), algorithm_version: ALGO_VERSION }),
      });
      if (!p.ok) { console.error(`  PATCH FAIL ${p.status} ${await p.text()}`); process.exit(1); }
      wrote++;
      await fetch(`${URL}/rest/v1/gorilla_score_corrections`, {
        method: "POST", headers,
        body: JSON.stringify({ product_name: row.product_name, barcode: row.barcode, old_score: row.gorilla_score, new_score: score, correction_reason: `${plan.kind}: ${plan.reason}`, grade_after: grade, algorithm_version: ALGO_VERSION, batch_id: BATCH_ID }),
      }).catch(() => null);
    }
  }
  console.log("Band distribution (6 rows)  before:", JSON.stringify(before), " after:", JSON.stringify(after));
  if (!DRY) { writeFileSync("scripts/_six-backup.json", JSON.stringify(backup, null, 1)); console.log(`\nWROTE ${wrote} row(s), batch ${BATCH_ID}; originals in scripts/_six-backup.json`); }
  else console.log("\nDRY-RUN: nothing written.");
}
main();
