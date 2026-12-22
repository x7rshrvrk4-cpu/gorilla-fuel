// Recipe import: turn recipe text (pasted, OCR'd from a photo, or from a page's schema.org data) into a
// priced, scored planner recipe. Pure functions — no network, no React — so they run in the browser and on
// the server and are easy to test.
//
// Honesty rules:
//  - Only ingredients we can confidently match to a priced pantry staple are costed and counted in the macros.
//    Everything else is listed as "not priced" so the cost and Meal Score are labelled partial, never implied complete.
//  - If too few ingredients match, the recipe is refused rather than shown with a misleading price.
//  - Quantities (cups, cloves, cans…) are converted with typical household weights; they are estimates.

import { PANTRY_BY_ID } from "../../fitness/lib/pantryLibrary";
import { NUTRITION_PER_100G } from "../../fitness/lib/recipeNutrition";
import { PRICES } from "./plannerData";
import type { Recipe, RecipeIngredient, RecipeMealType } from "../../fitness/lib/recipes";

export type ParsedRecipe = { title: string; ingredientLines: string[]; steps: string[]; servings: number | null; timeMin: number | null };

export type ImportedRecipe = {
  recipe: Recipe;
  items: [string, number][];
  /** Ingredient lines we matched to a priced staple, with the grams we assumed. */
  matched: { line: string; id: string; grams: number }[];
  /** Ingredient lines we could not price (seasonings, sauces, unusual items). */
  unmatched: string[];
  servingsAssumed: boolean;
};

const MAX_LINES = 60;

// ───────────────────────────── text → ParsedRecipe ─────────────────────────────

const ING_HEAD = /^\s*(?:ingredients?|what you.?ll need|you will need)\s*:?\s*$/i;
const STEP_HEAD = /^\s*(?:instructions?|directions?|method|steps?|preparation|how to make(?: it)?)\s*:?\s*$/i;
const BULLET = /^\s*(?:[-•*·▪●◦]|\d+[.)])\s*/;
const START_QTY = /^\s*(?:\d|[½¼¾⅓⅔⅛]|a\b|an\b|one\b|two\b|three\b|half\b)/i;

/** Parse free text (a paste, or OCR output) into a title, ingredient lines and steps. */
export function parseRecipeText(text: string): ParsedRecipe {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean);
  let mode: "title" | "ing" | "step" = "title";
  let title = "";
  const ing: string[] = [], steps: string[] = [];
  let sawHeading = false;
  for (const raw of lines) {
    if (ING_HEAD.test(raw)) { mode = "ing"; sawHeading = true; continue; }
    if (STEP_HEAD.test(raw)) { mode = "step"; sawHeading = true; continue; }
    const line = raw.replace(BULLET, "").trim();
    if (!line) continue;
    if (mode === "title") {
      if (!title) title = line.slice(0, 120);
      else if (!sawHeading && START_QTY.test(line)) ing.push(line); // no headings: quantity-led lines are ingredients
      else if (!sawHeading && line.length > 60) steps.push(line);
      continue;
    }
    (mode === "ing" ? ing : steps).push(line);
  }
  const all = text.toLowerCase();
  const sv = all.match(/(?:serves|servings?|yield|makes)\s*:?\s*(\d{1,2})/);
  const tm = all.match(/(?:total time|ready in|time)\s*:?\s*(\d{1,3})\s*(?:min|minutes)/);
  return { title: title || "Imported recipe", ingredientLines: ing.slice(0, MAX_LINES), steps: steps.slice(0, 40), servings: sv ? Number(sv[1]) : null, timeMin: tm ? Number(tm[1]) : null };
}

/** ISO-8601 duration (PT1H30M) → minutes. */
function isoToMin(v: unknown): number | null {
  if (typeof v !== "string") return null;
  const m = v.match(/^P(?:\d+D)?T?(?:(\d+)H)?(?:(\d+)M)?/i);
  if (!m) return null;
  const mins = (Number(m[1] || 0) * 60) + Number(m[2] || 0);
  return mins > 0 ? mins : null;
}

function textOf(v: unknown): string[] {
  if (typeof v === "string") return [v.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()].filter(Boolean);
  if (Array.isArray(v)) return v.flatMap(textOf);
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (o.itemListElement) return textOf(o.itemListElement);
    if (typeof o.text === "string") return textOf(o.text);
    if (typeof o.name === "string") return textOf(o.name);
  }
  return [];
}

/** Find a schema.org Recipe inside parsed JSON-LD (single object, array or @graph). */
export function findLdRecipe(node: unknown): Record<string, unknown> | null {
  if (Array.isArray(node)) { for (const n of node) { const r = findLdRecipe(n); if (r) return r; } return null; }
  if (!node || typeof node !== "object") return null;
  const o = node as Record<string, unknown>;
  const t = o["@type"];
  if (t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"))) return o;
  if (o["@graph"]) return findLdRecipe(o["@graph"]);
  return null;
}

export function parseLdRecipe(ld: Record<string, unknown>): ParsedRecipe {
  const y = textOf(ld.recipeYield).join(" ").match(/\d{1,2}/);
  return {
    title: (textOf(ld.name)[0] ?? "Imported recipe").slice(0, 120),
    ingredientLines: textOf(ld.recipeIngredient).slice(0, MAX_LINES),
    steps: textOf(ld.recipeInstructions).slice(0, 40),
    servings: y ? Number(y[0]) : null,
    timeMin: isoToMin(ld.totalTime) ?? isoToMin(ld.cookTime),
  };
}

// ───────────────────────────── ingredient line → grams ─────────────────────────────

const FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125 };
const WORD_NUM: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, half: 0.5 };

function leadingQty(s: string): { qty: number; rest: string } | null {
  let t = s.trim();
  let qty = 0, got = false;
  const w = t.match(/^(a|an|one|two|three|four|half)\b\s*/i);
  if (w) { qty = WORD_NUM[w[1].toLowerCase()]; t = t.slice(w[0].length); got = true; }
  else {
    let m: RegExpMatchArray | null;
    if ((m = t.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)/))) { qty = parseInt(m[1], 10) + parseInt(m[2], 10) / parseInt(m[3], 10); }
    else if ((m = t.match(/^(\d+)\s*\/\s*(\d+)/))) { qty = parseInt(m[1], 10) / parseInt(m[2], 10); }
    else if ((m = t.match(/^(\d+(?:\.\d+)?)?\s*([½¼¾⅓⅔⅛])/))) { qty = (m[1] ? parseFloat(m[1]) : 0) + FRACTIONS[m[2]]; }
    else if ((m = t.match(/^(\d+(?:\.\d+)?)/))) { qty = parseFloat(m[1]); }
    if (m) {
      t = t.slice(m[0].length); got = true;
      const rng = t.match(/^\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)/); // "2-3" → use the lower number
      if (rng) t = t.slice(rng[0].length);
    }
  }
  return got ? { qty, rest: t.trim() } : null;
}

const UNIT_G: Record<string, number> = { g: 1, gram: 1, grams: 1, kg: 1000, oz: 28.35, ounce: 28.35, ounces: 28.35, lb: 453.6, lbs: 453.6, pound: 453.6, pounds: 453.6 };
const UNIT_ML: Record<string, number> = { ml: 1, l: 1000, litre: 1000, liter: 1000, cup: 240, cups: 240, tbsp: 15, tablespoon: 15, tablespoons: 15, tbs: 15, tsp: 5, teaspoon: 5, teaspoons: 5 };

/** grams per 240 mL cup, for ingredients that are measured by volume. */
const DENSITY_CUP: Record<string, number> = {
  "olive-oil": 216, honey: 340, "pure-maple-syrup": 315, "rolled-oats": 90, "brown-rice": 190, quinoa: 170, lentils: 190, "chia-seeds": 190,
  almonds: 140, walnuts: 120, "natural-peanut-butter": 258, tahini: 240, "almond-butter": 250, milk: 245, "greek-yogurt": 245, "coconut-milk": 240,
  "cocoa-powder": 85, spinach: 30, kale: 67, "mixed-greens": 30, romaine: 47, broccoli: 90, carrots: 128, "bell-peppers": 150, "red-onion": 160,
  "cherry-tomatoes": 150, cucumber: 120, mushrooms: 70, zucchini: 124, cabbage: 90, cauliflower: 100, corn: 165, peas: 145, "black-beans": 180,
  chickpeas: 165, cheddar: 113, feta: 150, parmesan: 100, berries: 150, mango: 165, apple: 125, banana: 225, "pumpkin-puree": 245, dates: 150,
  "cottage-cheese": 225, edamame: 155, "sweet-potato": 133, potato: 150, "green-beans": 110, "whole-wheat-pasta": 100, couscous: 170, farro: 190,
  "pumpkin-seeds": 130, "sunflower-seeds": 140, butter: 227, "almond-milk": 240, "rice-noodles": 100, "brussels-sprouts": 88, asparagus: 134,
};
/** grams for a counted item ("2 eggs", "3 cloves garlic", "1 avocado"). */
const COUNT_G: Record<string, number> = {
  eggs: 50, garlic: 3, banana: 118, apple: 182, avocado: 150, carrots: 61, "red-onion": 110, potato: 170, "sweet-potato": 130, "bell-peppers": 150,
  "cherry-tomatoes": 17, zucchini: 200, cucumber: 300, "corn-tortillas": 26, "whole-grain-bread": 30, mango: 200, dates: 24, cauliflower: 600, cabbage: 900, broccoli: 300,
  "chicken-breast": 170, "chicken-thigh": 110, "sirloin-steak": 200, "pork-tenderloin": 400,
};
/** grams of food in one can, drained for beans and legumes. */
const CAN_G: Record<string, number> = { "black-beans": 240, chickpeas: 240, "canned-tuna": 140, "canned-salmon": 213, "coconut-milk": 400, sardines: 106, "pumpkin-puree": 398 };

const DRY_WEIGHT = new Set(["brown-rice", "quinoa", "lentils", "farro", "couscous", "whole-wheat-pasta", "chickpea-pasta", "rice-noodles", "rolled-oats"]);

type Alias = [RegExp, string];
// Order matters: most specific first.
const ALIASES: Alias[] = [
  [/\bchicken\b.*\bbreast/, "chicken-breast"], [/\bchicken\b.*\bthigh/, "chicken-thigh"], [/\bground chicken\b/, "ground-chicken"],
  [/\bground turkey\b|\bturkey mince\b/, "ground-turkey"], [/\bground beef\b|\bbeef mince\b|\blean beef\b/, "lean-ground-beef"],
  [/\bsirloin\b|\bsteak\b/, "sirloin-steak"], [/\bpork (?:tenderloin|loin)\b/, "pork-tenderloin"], [/\bbacon\b/, "bacon"],
  [/\bsalmon\b.*\b(?:can|canned|tin)\b|\b(?:can|canned|tin)\b.*\bsalmon\b/, "canned-salmon"], [/\bsalmon\b/, "salmon"],
  [/\btuna\b/, "canned-tuna"], [/\bsardines?\b/, "sardines"], [/\bshrimp\b|\bprawns?\b/, "shrimp"], [/\b(?:cod|tilapia|haddock|white fish|halibut)\b/, "white-fish"],
  [/\begg(?:s)?\b/, "eggs"], [/\bfirm tofu\b|\btofu\b/, "tofu"], [/\btempeh\b/, "tempeh"], [/\bedamame\b/, "edamame"],
  [/\bgreek yogh?urt\b|\bplain yogh?urt\b|\byogh?urt\b/, "greek-yogurt"], [/\bcottage cheese\b/, "cottage-cheese"], [/\bfeta\b/, "feta"],
  [/\bparmesan\b|\bparmigiano\b/, "parmesan"], [/\bcheddar\b/, "cheddar"], [/\bcoconut milk\b/, "coconut-milk"], [/\balmond milk\b/, "almond-milk"],
  [/\bmilk\b/, "milk"], [/\bbutter\b(?! beans?)/, "butter"], [/\bpeanut butter\b/, "natural-peanut-butter"], [/\balmond butter\b/, "almond-butter"], [/\btahini\b/, "tahini"],
  [/\bblack beans?\b/, "black-beans"], [/\bchickpeas?\b|\bgarbanzo/, "chickpeas"], [/\blentils?\b/, "lentils"],
  [/\brolled oats\b|\boats\b|\boatmeal\b/, "rolled-oats"], [/\bbrown rice\b/, "brown-rice"], [/\bquinoa\b/, "quinoa"], [/\bfarro\b/, "farro"], [/\bcouscous\b/, "couscous"],
  [/\bchickpea pasta\b/, "chickpea-pasta"], [/\bwhole[ -]?wheat pasta\b|\bwhole[ -]?grain pasta\b/, "whole-wheat-pasta"], [/\brice noodles?\b/, "rice-noodles"],
  [/\bcorn tortillas?\b/, "corn-tortillas"], [/\bwhole[ -]?(?:grain|wheat) bread\b/, "whole-grain-bread"],
  [/\bolive oil\b/, "olive-oil"], [/\bavocados?\b/, "avocado"], [/\balmonds?\b/, "almonds"], [/\bwalnuts?\b/, "walnuts"], [/\bchia\b/, "chia-seeds"],
  [/\bpumpkin seeds\b|\bpepitas\b/, "pumpkin-seeds"], [/\bsunflower seeds\b/, "sunflower-seeds"], [/\bdates?\b/, "dates"], [/\bhoney\b/, "honey"],
  [/\bmaple syrup\b/, "pure-maple-syrup"], [/\bcocoa\b|\bcacao powder\b/, "cocoa-powder"], [/\bdark chocolate\b/, "dark-chocolate"], [/\bpumpkin pur[ée]e\b/, "pumpkin-puree"],
  [/\bspinach\b/, "spinach"], [/\bkale\b/, "kale"], [/\bmixed greens\b|\bsalad greens\b|\barugula\b/, "mixed-greens"], [/\bromaine\b/, "romaine"],
  [/\bbroccoli\b/, "broccoli"], [/\bcauliflower\b/, "cauliflower"], [/\bcabbage\b/, "cabbage"], [/\bbrussels sprouts?\b/, "brussels-sprouts"], [/\basparagus\b/, "asparagus"],
  [/\bgreen beans?\b/, "green-beans"], [/\bpeas\b/, "peas"], [/\bcorn\b(?! tortilla)/, "corn"], [/\bsweet potato(?:es)?\b/, "sweet-potato"], [/\bpotato(?:es)?\b/, "potato"],
  [/\bcarrots?\b/, "carrots"], [/\bbell peppers?\b|\bred peppers?\b|\bgreen peppers?\b|\byellow peppers?\b/, "bell-peppers"], [/\bzucchini\b|\bcourgette\b/, "zucchini"],
  [/\bcucumbers?\b/, "cucumber"], [/\bmushrooms?\b/, "mushrooms"], [/\btomato(?:es)?\b/, "cherry-tomatoes"], [/\bonions?\b/, "red-onion"], [/\bgarlic\b/, "garlic"],
  [/\bbanana/, "banana"], [/\bapples?\b/, "apple"], [/\bmango\b/, "mango"], [/\bberries\b|\bblueberr|\bstrawberr|\braspberr/, "berries"],
];
// A name that is a sauce/stock/seasoning etc. is never matched to a whole-food staple ("chicken broth" ≠ chicken).
const PROCESSED = /\b(?:broth|stock|bouillon|sauce|paste|juice|soup|seasoning|spice|dressing|extract|zest|vinegar|flour|sugar|salt|pepper flakes|powder|cubes?)\b/;

function matchPantry(name: string): string | null {
  const n = name.toLowerCase();
  if (PROCESSED.test(n) && !/cocoa|protein powder/.test(n)) return null;
  if (/\b(?:green|spring) onions?\b|\bscallions?\b|\bshallots?\b|\bonion (?:powder|salt)\b/.test(n)) return null; // not the priced red onion
  for (const [re, id] of ALIASES) if (re.test(n) && PANTRY_BY_ID[id] && PRICES[id] && NUTRITION_PER_100G[id]) return id;
  return null;
}

/** One ingredient line → matched staple + estimated grams, or null if we can't price it honestly. */
export function parseIngredientLine(line: string): { id: string; grams: number } | null {
  // drop grocery-price annotations some sites add, e.g. "2 cloves garlic ($0.16)"
  const clean = line.replace(/\(\s*[$£€]\s*[\d.,]+\s*\)/g, "").trim();
  const q = leadingQty(clean);
  const qty = q?.qty ?? 1;
  let rest = (q?.rest ?? clean).toLowerCase();
  // "1 (15 oz) can chickpeas"
  let canOz: number | null = null;
  const paren = rest.match(/^\(\s*(\d+(?:\.\d+)?)\s*(oz|ounce|g|ml)[^)]*\)\s*/);
  if (paren) { canOz = paren[2] === "oz" || paren[2] === "ounce" ? parseFloat(paren[1]) * 28.35 : parseFloat(paren[1]); rest = rest.slice(paren[0].length); }
  const unitM = rest.match(/^([a-z]+)\.?\s*(?:of\s+)?/);
  let unit = unitM ? unitM[1] : "";
  const isUnit = unit in UNIT_G || unit in UNIT_ML || ["can", "cans", "tin", "tins", "clove", "cloves", "pinch", "slice", "slices", "piece", "pieces", "bunch", "handful"].includes(unit);
  const name = isUnit && unitM ? rest.slice(unitM[0].length) : rest;
  if (!isUnit) unit = "";
  const id = matchPantry(name);
  if (!id) return null;

  let grams: number | null = null;
  if (unit in UNIT_G) grams = qty * UNIT_G[unit];
  else if (unit in UNIT_ML) grams = (qty * UNIT_ML[unit] / 240) * (DENSITY_CUP[id] ?? 240);
  else if (unit === "can" || unit === "cans" || unit === "tin" || unit === "tins") grams = qty * (canOz ? canOz * (id === "black-beans" || id === "chickpeas" ? 0.6 : 1) : CAN_G[id] ?? 0);
  else if (unit === "clove" || unit === "cloves") grams = qty * 3;
  else if (unit === "slice" || unit === "slices") grams = qty * (COUNT_G[id] ?? 30);
  else if (unit === "") grams = qty * (id === "cherry-tomatoes" && !/cherry|grape/.test(name) ? 120 : COUNT_G[id] ?? 0);
  // Grains, pasta and lentils are priced and scored by DRY weight; a "cooked" measure is roughly a third of that.
  if (grams && /\bcooked\b/.test(rest) && DRY_WEIGHT.has(id)) grams *= 0.35;
  if (!grams || !Number.isFinite(grams) || grams <= 0) return null;
  // Stay in a believable range for one ingredient in one recipe.
  if (grams > 3000) return null;
  return { id, grams: Math.round(grams) };
}

// ───────────────────────────── ParsedRecipe → priced recipe ─────────────────────────────

function newId(title: string): string {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "recipe";
  return `imp-${slug}-${Math.random().toString(36).slice(2, 7)}`;
}

export type ImportResult = { ok: true; imported: ImportedRecipe } | { ok: false; reason: string };

/** Build a planner recipe from parsed text. Refuses (with a reason) when too little can be priced. */
export function buildImported(parsed: ParsedRecipe, mealType: RecipeMealType, servingsOverride?: number | null): ImportResult {
  const lines = parsed.ingredientLines;
  if (lines.length < 2) return { ok: false, reason: "We could not find an ingredient list. Paste the ingredients one per line, under an \"Ingredients\" heading." };
  const merged: Record<string, number> = {};
  const matched: ImportedRecipe["matched"] = [];
  const unmatched: string[] = [];
  for (const line of lines) {
    const m = parseIngredientLine(line);
    if (!m) { unmatched.push(line); continue; }
    merged[m.id] = (merged[m.id] ?? 0) + m.grams;
    matched.push({ line, id: m.id, grams: m.grams });
  }
  const ids = Object.keys(merged);
  if (ids.length < 2 || matched.length / lines.length < 0.5) {
    return { ok: false, reason: `We could only price ${matched.length} of ${lines.length} ingredient lines, which is too few to give an honest cost or score. Staples like chicken, rice, beans, eggs, oats and common vegetables match best.` };
  }
  const servingsAssumed = !(servingsOverride ?? parsed.servings);
  const servings = Math.min(12, Math.max(1, Math.round(servingsOverride ?? parsed.servings ?? 4)));
  const t = [0, 0, 0, 0];
  for (const id of ids) { const n = NUTRITION_PER_100G[id]; for (let i = 0; i < 4; i++) t[i] += (n[i] * merged[id]) / 100; }
  const macros = { calories: Math.round(t[0] / servings), protein: Math.round(t[1] / servings), carbs: Math.round(t[2] / servings), fat: Math.round(t[3] / servings) };
  const ingredients: RecipeIngredient[] = [
    ...matched.map((m) => ({ pantryId: m.id, name: PANTRY_BY_ID[m.id]?.name ?? m.id, qty: m.line.slice(0, 80), core: m.grams >= 60 })),
    ...unmatched.map((u) => ({ pantryId: null, name: u.slice(0, 80), qty: "" })),
  ];
  const recipe: Recipe = {
    id: newId(parsed.title), title: parsed.title.slice(0, 100), mealType, goals: ["maintain"], diet: [],
    timeMin: parsed.timeMin && parsed.timeMin > 0 ? Math.min(parsed.timeMin, 240) : 30, servings, ingredients,
    steps: parsed.steps.length ? parsed.steps.map((s) => s.slice(0, 400)) : ["Method not imported — follow the original recipe."],
    macros, gorillaNote: `Imported recipe. Cost, macros and Meal Score cover only the ${matched.length} of ${lines.length} ingredient lines we could price; seasonings and sauces are not counted.`,
  };
  return { ok: true, imported: { recipe, items: ids.map((id) => [id, merged[id]] as [string, number]), matched, unmatched, servingsAssumed } };
}
