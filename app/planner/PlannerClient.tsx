"use client";

import { useEffect, useMemo, useState } from "react";
import { RECIPES } from "../fitness/lib/recipes";
import type { RecipeDiet, RecipeGoal, RecipeMealType } from "../fitness/lib/recipes";
import { PANTRY_BY_ID } from "../fitness/lib/pantryLibrary";
import { APPLIANCES, ALL_APPLIANCES, STORE_TIERS, AVOID_GROUPS, COMMON_STAPLES, MEAL_ORDER, CATEGORY_LABEL, buildPlan, getRecipe, recipeCostPerServing, recipeScore, priceMult, registerImported } from "./lib/planner";
import type { PlanInputs, PlanResult, Slot } from "./lib/planner";
import { GRADE_COLORS, gradeFromScore } from "../scan/lib/scoring";
import ImportPanel from "./ImportPanel";
import type { ImportedRecipe } from "./lib/recipeImport";

const STORAGE_KEY = "gf-planner-v1";
const IMPORTS_KEY = "gf-planner-imports-v1";
type StoredImport = { recipe: ImportedRecipe["recipe"]; items: [string, number][] };
function validImport(x: unknown): x is StoredImport {
  const o = x as StoredImport;
  return !!o && typeof o === "object" && !!o.recipe && typeof o.recipe.id === "string" && o.recipe.id.startsWith("imp-") && typeof o.recipe.title === "string"
    && Array.isArray(o.items) && o.items.every((it) => Array.isArray(it) && typeof it[0] === "string" && typeof it[1] === "number" && it[1] > 0 && it[1] < 5000)
    && Array.isArray(o.recipe.steps) && Array.isArray(o.recipe.ingredients) && o.recipe.macros && typeof o.recipe.servings === "number" && o.recipe.servings >= 1;
}
const DIETS: { key: RecipeDiet; label: string }[] = [
  { key: "high-protein", label: "High-protein" }, { key: "vegetarian", label: "Vegetarian" }, { key: "vegan", label: "Vegan" },
  { key: "gluten-free", label: "Gluten-free" }, { key: "dairy-free", label: "Dairy-free" },
];
const GOALS: { key: RecipeGoal; label: string }[] = [{ key: "lean", label: "Lean" }, { key: "build", label: "Build" }, { key: "maintain", label: "Maintain" }];
const DEFAULTS: PlanInputs = { budget: 150, days: 7, people: 2, types: ["breakfast", "lunch", "dinner"], diet: null, goal: null, avoid: [], have: [], mode: "score", maxTime: null, appliances: ALL_APPLIANCES, priceAdj: 0, usualSpend: null };

const money = (n: number) => `$${n.toFixed(2)}`;
function fmtAmount(g: number) { return g >= 1000 ? `${(g / 1000).toFixed(1)} kg` : `${g} g`; }

function Pill({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={`rounded-full border px-3 py-1 text-xs capitalize transition-colors ${active ? "border-gold bg-gold/15 text-gold" : "border-line text-foreground/85 hover:border-gold/40 hover:text-foreground"}`}>
      {label}
    </button>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[10px] uppercase tracking-[0.2em] text-foreground/75">{label}</span>
      {children}
    </div>
  );
}

export default function PlannerClient() {
  const [inp, setInp] = useState<PlanInputs>(DEFAULTS);
  const [result, setResult] = useState<PlanResult | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const [alt, setAlt] = useState<PlanResult | null>(null);
  const [imports, setImports] = useState<StoredImport[]>([]);
  // Saving is held back until the stored values have been read, so a first render can never overwrite them.
  const [hydrated, setHydrated] = useState(false);
  const [target, setTarget] = useState<Record<string, string>>({});

  useEffect(() => {
    // Imported recipes must be registered before a shared link can reference them.
    try {
      const raw = localStorage.getItem(IMPORTS_KEY);
      const list = raw ? (JSON.parse(raw) as unknown[]).filter(validImport) : [];
      list.forEach((i) => registerImported(i.recipe, i.items));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
      setImports(list);
    } catch { /* ignore */ }
    try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) setInp({ ...DEFAULTS, ...JSON.parse(raw) }); } catch { /* ignore */ }
    // A shared link (#p=...) restores that exact plan.
    try {
      const m = window.location.hash.match(/^#p=(.+)$/);
      if (m) {
        const { i, s, r: sharedImports } = JSON.parse(decodeURIComponent(escape(atob(m[1]))));
        if (Array.isArray(sharedImports)) {
          const ok = (sharedImports as unknown[]).filter(validImport).slice(0, 12);
          ok.forEach((x) => registerImported(x.recipe, x.items));
          setImports((cur) => [...cur, ...ok.filter((x) => !cur.some((c) => c.recipe.id === x.recipe.id))]);
        }
        const merged: PlanInputs = { ...DEFAULTS, ...i };
        const defs: Slot[] = [];
        for (let d = 1; d <= merged.days; d++) for (const t of merged.types) defs.push({ day: d, type: t, recipeId: "" });
        if (Array.isArray(s) && s.length === defs.length && s.every((id: unknown) => typeof id === "string" && getRecipe(id as string))) {
          const restored = defs.map((x, k) => ({ ...x, recipeId: s[k] as string }));
          setInp(merged); setSlots(restored); setResult(buildPlan(merged, restored));
        }
      }
    } catch { /* ignore a malformed link */ }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(inp)); } catch { /* ignore */ }
  }, [inp, hydrated]);

  const set = <K extends keyof PlanInputs>(k: K, v: PlanInputs[K]) => setInp((p) => ({ ...p, [k]: v }));
  const toggleIn = (k: "types" | "avoid" | "have" | "appliances", v: string) =>
    setInp((p) => {
      const arr = new Set(p[k] as string[]);
      if (arr.has(v)) arr.delete(v); else arr.add(v);
      return { ...p, [k]: [...arr] } as PlanInputs;
    });

  const run = () => {
    setBusy(true);
    setTimeout(() => {
      const r = buildPlan(inp);
      // The same inputs planned the other way (score-first vs cheapest-first), so the price/score trade-off is visible.
      const other = buildPlan({ ...inp, mode: inp.mode === "score" ? "cheap" : "score" });
      setResult(r); setSlots(r.slots); setAlt(other.mealCount > 0 ? other : null); setBusy(false);
    }, 20);
  };
  const swap = (idx: number, recipeId: string) => {
    if (!slots) return;
    const next = slots.map((s, i) => (i === idx ? { ...s, recipeId } : s));
    setSlots(next);
    setResult(buildPlan(inp, next));
    setAlt(null);
  };

  const pools = useMemo(() => {
    const out: Record<string, string[]> = {};
    for (const t of MEAL_ORDER) out[t] = RECIPES.filter((r) => r.mealType === t).map((r) => r.id);
    return out;
  }, []);

  const byDay = useMemo(() => {
    const m: Record<number, { s: Slot; idx: number }[]> = {};
    (result?.slots ?? []).forEach((s, idx) => { (m[s.day] ??= []).push({ s, idx }); });
    return m;
  }, [result]);

  const grocery = result?.grocery ?? [];
  const groups = useMemo(() => {
    const g: Record<string, typeof grocery> = {};
    for (const l of grocery) (g[l.category] ??= []).push(l);
    return g;
  }, [grocery]);

  const copyList = async () => {
    if (!result) return;
    const lines = [`Gorilla Fuel grocery list — ${inp.days} days, ${inp.people} ${inp.people === 1 ? "person" : "people"}, estimated ${money(result.shoppingTotal)}`, ""];
    for (const [cat, items] of Object.entries(groups)) {
      lines.push(CATEGORY_LABEL[cat] ?? cat);
      for (const l of items.filter((x) => !x.have)) lines.push(`- ${l.name}: ${fmtAmount(l.grams)}${l.packages ? ` (${l.packages} × ${l.label})` : ""} ~${money(l.cost)}`);
      lines.push("");
    }
    try { await navigator.clipboard.writeText(lines.join("\n")); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
  };

  const printPlan = () => {
    const root = document.getElementById("plan-print-root");
    const closed = root ? Array.from(root.querySelectorAll("details")).filter((d) => !d.open) : [];
    closed.forEach((d) => { d.open = true; });
    const restore = () => { closed.forEach((d) => { d.open = false; }); window.removeEventListener("afterprint", restore); };
    window.addEventListener("afterprint", restore);
    window.print();
  };
  const sharePlan = async () => {
    if (!slots) return;
    const used = imports.filter((im) => slots.some((x) => x.recipeId === im.recipe.id));
    const payload = { i: inp, s: slots.map((x) => x.recipeId), ...(used.length ? { r: used } : {}) };
    const hash = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    const url = `${window.location.origin}/planner#p=${hash}`;
    const text = `My Gorilla Fuel meal plan: ${inp.days} days, ${money(result?.shoppingTotal ?? 0)} estimated, avg Meal Score ${result?.avgScore}.`;
    try {
      if (navigator.share) { await navigator.share({ title: "Gorilla Fuel meal plan", text, url }); return; }
    } catch { /* user cancelled or share failed — fall through to copy */ }
    try { await navigator.clipboard.writeText(`${text} ${url}`); setShared(true); setTimeout(() => setShared(false), 2000); } catch { /* ignore */ }
  };

  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(IMPORTS_KEY, JSON.stringify(imports)); } catch { /* ignore */ }
  }, [imports, hydrated]);
  const saveImport = (imp: ImportedRecipe) => setImports((cur) => (cur.some((c) => c.recipe.id === imp.recipe.id) ? cur : [...cur, { recipe: imp.recipe, items: imp.items }]));
  const removeImport = (id: string) => setImports((cur) => cur.filter((c) => c.recipe.id !== id));
  const placeImport = (id: string) => {
    const idx = Number(target[id] ?? "0");
    if (!slots || !slots[idx]) return;
    swap(idx, id);
  };

  const over = result && !result.withinBudget;
  const leftover = result ? inp.budget - result.shoppingTotal : 0;

  return (
    <div id="plan-print-root" className="mt-8 flex flex-col gap-6">
      <section className="flex flex-col gap-5 rounded-sm border border-line bg-surface/50 p-4 print:hidden">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Weekly budget (CAD)">
            <input id="plan-budget" type="number" min={20} max={1000} step={5} value={inp.budget} onChange={(e) => set("budget", Math.max(0, Number(e.target.value)))} className="w-full rounded-sm border border-line bg-background px-3 py-2 text-sm text-foreground focus:border-gold focus:outline-none" />
          </Field>
          <Field label="Days cooking">
            <select id="plan-days" value={inp.days} onChange={(e) => set("days", Number(e.target.value))} className="w-full rounded-sm border border-line bg-background px-3 py-2 text-sm text-foreground focus:border-gold focus:outline-none">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Field>
          <Field label="People eating">
            <select id="plan-people" value={inp.people} onChange={(e) => set("people", Number(e.target.value))} className="w-full rounded-sm border border-line bg-background px-3 py-2 text-sm text-foreground focus:border-gold focus:outline-none">
              {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Field>
        </div>
        <Field label="What I usually spend on groceries per week (optional)">
          <input id="plan-usual" type="number" min={0} max={2000} step={5} placeholder="e.g. 180" value={inp.usualSpend ?? ""} onChange={(e) => set("usualSpend", e.target.value === "" ? null : Math.max(0, Number(e.target.value)))} className="w-full rounded-sm border border-line bg-background px-3 py-2 text-sm text-foreground focus:border-gold focus:outline-none sm:max-w-xs" />
          <p className="text-[11px] text-foreground/65">Only used to show how this plan compares with your own habit. Stays on your device.</p>
        </Field>
        <Field label="Meals each day">
          <div className="flex flex-wrap gap-2">
            {MEAL_ORDER.map((t) => <Pill key={t} active={inp.types.includes(t)} onClick={() => toggleIn("types", t)} label={t} />)}
          </div>
        </Field>
        <Field label="Goal">
          <div className="flex flex-wrap gap-2">
            <Pill active={inp.goal === null} onClick={() => set("goal", null)} label="Any" />
            {GOALS.map((g) => <Pill key={g.key} active={inp.goal === g.key} onClick={() => set("goal", inp.goal === g.key ? null : g.key)} label={g.label} />)}
          </div>
        </Field>
        <Field label="Diet">
          <div className="flex flex-wrap gap-2">
            <Pill active={inp.diet === null} onClick={() => set("diet", null)} label="Any" />
            {DIETS.map((d) => <Pill key={d.key} active={inp.diet === d.key} onClick={() => set("diet", inp.diet === d.key ? null : d.key)} label={d.label} />)}
          </div>
        </Field>
        <Field label="Time per meal">
          <div className="flex flex-wrap gap-2">
            <Pill active={inp.maxTime === null} onClick={() => set("maxTime", null)} label="Any" />
            {[15, 30].map((m) => <Pill key={m} active={inp.maxTime === m} onClick={() => set("maxTime", inp.maxTime === m ? null : m)} label={`Under ${m} min`} />)}
          </div>
        </Field>
        <Field label="Appliances I have">
          <div className="flex flex-wrap gap-2">
            {APPLIANCES.map((a) => <Pill key={a.key} active={inp.appliances.includes(a.key)} onClick={() => toggleIn("appliances", a.key)} label={a.label} />)}
          </div>
          <p className="text-[11px] text-foreground/65">Turn one off and we skip recipes whose method needs it. Cold, no-cook meals always work.</p>
        </Field>
        <Field label="Where I shop (price level)">
          <div className="flex flex-wrap gap-2">
            {STORE_TIERS.map((t) => <Pill key={t.key} active={inp.priceAdj === t.adj} onClick={() => set("priceAdj", t.adj)} label={t.label} />)}
          </div>
          <p className="text-[11px] text-foreground/65">
            {STORE_TIERS.find((t) => t.adj === inp.priceAdj)?.examples ?? "Custom adjustment"}. These are rough price levels, not live store prices: a discount grocer is assumed about 10% under the Ontario average and a full-service grocer about 8% over. Your basket and week will differ.
          </p>
        </Field>
        <Field label="Avoid">
          <div className="flex flex-wrap gap-2">
            {Object.entries(AVOID_GROUPS).map(([k, v]) => <Pill key={k} active={inp.avoid.includes(k)} onClick={() => toggleIn("avoid", k)} label={v.label} />)}
          </div>
        </Field>
        <details className="rounded-sm border border-line/70 bg-background/40 px-3 py-2">
          <summary className="cursor-pointer list-none text-xs font-display uppercase tracking-[0.15em] text-gold">Already in my kitchen (not counted in the cost) ▾</summary>
          <div className="mt-2 flex flex-wrap gap-2">
            {COMMON_STAPLES.map((id) => <Pill key={id} active={inp.have.includes(id)} onClick={() => toggleIn("have", id)} label={PANTRY_BY_ID[id]?.name ?? id} />)}
          </div>
        </details>
        <Field label="Planning style">
          <div className="flex flex-wrap gap-2">
            <Pill active={inp.mode === "score"} onClick={() => set("mode", "score")} label="Best score within budget" />
            <Pill active={inp.mode === "cheap"} onClick={() => set("mode", "cheap")} label="Cheapest first" />
          </div>
        </Field>
        <button onClick={run} disabled={busy} className="rounded-sm bg-gold px-6 py-3 font-display text-lg tracking-widest text-background transition-opacity hover:opacity-90 disabled:opacity-60">
          {busy ? "PLANNING…" : result ? "REBUILD MY PLAN" : "BUILD MY PLAN"}
        </button>
      </section>

      <ImportPanel priceAdj={inp.priceAdj} onSave={saveImport} />

      {imports.length > 0 && (
        <section className="flex flex-col gap-3 print:hidden">
          <h2 className="font-display text-xl tracking-wide text-gold">MY IMPORTED RECIPES</h2>
          {imports.map((im) => (
            <div key={im.recipe.id} className="gorilla-card flex flex-col gap-2 rounded-sm p-3">
              <p className="font-display text-lg leading-tight text-foreground">{im.recipe.title}</p>
              <p className="text-xs text-foreground/75">{im.recipe.mealType} · {im.recipe.macros.calories} kcal · {im.recipe.macros.protein} g protein · about {money(recipeCostPerServing(im.recipe.id, priceMult(inp.priceAdj)))} / serving · Meal Score {recipeScore(im.recipe.id)} <span className="text-foreground/55">(partial)</span></p>
              {slots && slots.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  <select aria-label={`Meal slot for ${im.recipe.title}`} value={target[im.recipe.id] ?? "0"} onChange={(e) => setTarget((t) => ({ ...t, [im.recipe.id]: e.target.value }))} className="min-w-0 rounded-sm border border-line bg-background px-2 py-1 text-xs text-foreground">
                    {slots.map((sl, i) => <option key={i} value={i}>Day {sl.day} · {sl.type}</option>)}
                  </select>
                  <button onClick={() => placeImport(im.recipe.id)} className="rounded-sm border border-gold px-3 py-1 text-xs font-display uppercase tracking-[0.15em] text-gold hover:bg-gold hover:text-background">Use in plan</button>
                  <button onClick={() => removeImport(im.recipe.id)} className="text-xs text-foreground/60 underline hover:text-foreground">Remove</button>
                </div>
              ) : (
                <div className="flex items-center gap-3 text-xs text-foreground/70">Build a plan first, then place this recipe in a meal slot. <button onClick={() => removeImport(im.recipe.id)} className="underline hover:text-foreground">Remove</button></div>
              )}
            </div>
          ))}
        </section>
      )}

      {result && (
        <>
          {result.message && result.mealCount === 0 && <p className="rounded-sm border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">{result.message}</p>}
          {result.mealCount > 0 && (
            <section className={`rounded-sm border p-5 ${over ? "border-red-500/50 bg-red-500/5" : "border-emerald-500/40 bg-emerald-500/5"}`}>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-foreground/75">Estimated grocery total</p>
                  <p className="font-display text-4xl text-foreground">{money(result.shoppingTotal)} <span className="text-base text-foreground/70">of {money(inp.budget)}</span></p>
                  <p className={`mt-1 text-sm ${over ? "text-red-300" : "text-emerald-300"}`}>
                    {over ? `${money(result.shoppingTotal - inp.budget)} over budget` : `${money(Math.max(0, leftover))} left in your budget`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-5 text-sm text-foreground/85">
                  <span><span className="block font-display text-2xl" style={{ color: GRADE_COLORS[gradeFromScore(result.avgScore)] }}>{result.avgScore} <span className="text-xs">{gradeFromScore(result.avgScore)}</span></span><span className="text-[10px] uppercase tracking-[0.15em] text-foreground/70">avg Meal Score</span></span>
                  <span><span className="block font-display text-2xl text-foreground">{result.mealCount}</span><span className="text-[10px] uppercase tracking-[0.15em] text-foreground/70">meals planned</span></span>
                  <span><span className="block font-display text-2xl text-foreground">{money(result.perPersonPerDay)}</span><span className="text-[10px] uppercase tracking-[0.15em] text-foreground/70">per person / day</span></span>
                </div>
              </div>
              {inp.usualSpend != null && inp.usualSpend > 0 && (
                <p className="mt-3 text-sm text-foreground/90">
                  {result.shoppingTotal <= inp.usualSpend
                    ? `That is ${money(inp.usualSpend - result.shoppingTotal)} less than the ${money(inp.usualSpend)} you said you usually spend per week${inp.days < 7 ? " (note: this plan covers " + inp.days + " days, so the gap is bigger than a full week would show)" : ""}.`
                    : `That is ${money(result.shoppingTotal - inp.usualSpend)} more than the ${money(inp.usualSpend)} you said you usually spend per week.`}
                </p>
              )}
              <p className="mt-3 text-xs leading-relaxed text-foreground/75">
                The total counts whole packages you would actually buy. What you eat from them costs about {money(result.usedTotal)}; the rest is leftover pantry stock.
                {result.message && <span className="block pt-1 text-red-300">{result.message}</span>}
              </p>
            </section>
          )}

          {result.mealCount > 0 && alt && (
            <section className="rounded-sm border border-line bg-surface/50 p-4 print:hidden">
              <h2 className="font-display text-lg tracking-wide text-gold">PRICE VS SCORE</h2>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {[{ label: inp.mode === "score" ? "Best score within budget (your plan)" : "Cheapest first (your plan)", r: result }, { label: inp.mode === "score" ? "Cheapest first" : "Best score within budget", r: alt }].map((x) => (
                  <div key={x.label} className="rounded-sm border border-line p-3">
                    <p className="text-[10px] uppercase tracking-[0.15em] text-foreground/70">{x.label}</p>
                    <p className="mt-1 font-display text-2xl text-foreground">{money(x.r.shoppingTotal)}</p>
                    <p className="text-sm" style={{ color: GRADE_COLORS[gradeFromScore(x.r.avgScore)] }}>Meal Score {x.r.avgScore} · {gradeFromScore(x.r.avgScore)}</p>
                    <p className="text-xs text-foreground/70">{money(x.r.perPersonPerDay)} per person / day</p>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-foreground/65">Same days, meals, filters and price level, planned two ways. Switch the planning style above to use the other one.</p>
            </section>
          )}

          {result.mealCount > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="font-display text-xl tracking-wide text-gold">YOUR PLAN</h2>
              {Object.entries(byDay).map(([day, list]) => (
                <details key={day} open={Number(day) === 1} className="gorilla-card group rounded-sm p-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between">
                    <span className="font-display text-lg text-foreground">Day {day}</span>
                    <span className="text-foreground/60 group-open:rotate-180">▾</span>
                  </summary>
                  <div className="mt-3 flex flex-col gap-4">
                    {list.map(({ s, idx }) => {
                      const r = getRecipe(s.recipeId);
                      const sc = recipeScore(s.recipeId);
                      return (
                        <div key={idx} className="flex flex-col gap-2 border-t border-line pt-3 first:border-t-0 first:pt-0">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-[10px] uppercase tracking-[0.2em] text-foreground/70">{s.type}</p>
                              <p className="font-display text-lg leading-tight text-foreground">{r.title}</p>
                              <p className="mt-0.5 text-xs text-foreground/75">{r.timeMin} min · {r.macros.calories} kcal · {r.macros.protein} g protein · about {money(recipeCostPerServing(r.id, priceMult(inp.priceAdj)))} / serving</p>
                            </div>
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border-2 font-display text-lg" style={{ borderColor: GRADE_COLORS[gradeFromScore(sc)], color: GRADE_COLORS[gradeFromScore(sc)] }} title="Gorilla Meal Score">{sc}</div>
                          </div>
                          <label className="flex items-center gap-2 text-xs text-foreground/75 print:hidden">
                            Swap
                            <select value={s.recipeId} onChange={(e) => swap(idx, e.target.value)} className="min-w-0 flex-1 rounded-sm border border-line bg-background px-2 py-1 text-xs text-foreground focus:border-gold focus:outline-none">
                              {pools[s.type].map((id) => {
                                const rr = getRecipe(id);
                                return <option key={id} value={id}>{rr.title} · {recipeScore(id)} · {money(recipeCostPerServing(id, priceMult(inp.priceAdj)))}</option>;
                              })}
                              {imports.length > 0 && (
                                <optgroup label="My imported recipes">
                                  {imports.map((im) => <option key={im.recipe.id} value={im.recipe.id}>{im.recipe.title} · {recipeScore(im.recipe.id)} · {money(recipeCostPerServing(im.recipe.id, priceMult(inp.priceAdj)))}</option>)}
                                </optgroup>
                              )}
                            </select>
                          </label>
                          <details className="group/m">
                            <summary className="cursor-pointer list-none text-xs font-display uppercase tracking-[0.15em] text-gold">Method ▾</summary>
                            <ol className="mt-2 flex flex-col gap-1 pl-4 text-sm text-foreground/85">
                              {r.steps.map((st, i) => <li key={i} className="list-decimal">{st}</li>)}
                            </ol>
                          </details>
                        </div>
                      );
                    })}
                  </div>
                </details>
              ))}
              <p className="text-xs text-foreground/65">Cooking a recipe once feeds several meals — repeated recipes are batch-cooked, which is where most of the savings come from. Swapping a meal re-prices the whole list.</p>
            </section>
          )}

          {result.mealCount > 0 && (
            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl tracking-wide text-gold">GROCERY LIST <span className="text-xs tracking-[0.15em] text-foreground/60">· in shop-floor order</span></h2>
                <div className="flex flex-wrap gap-2 print:hidden">
                  <button onClick={copyList} className="rounded-sm border border-gold px-4 py-2 text-xs font-display uppercase tracking-[0.15em] text-gold transition-colors hover:bg-gold hover:text-background">
                    {copied ? "Copied ✓" : "Copy list"}
                  </button>
                  <button onClick={printPlan} className="rounded-sm border border-gold px-4 py-2 text-xs font-display uppercase tracking-[0.15em] text-gold transition-colors hover:bg-gold hover:text-background">Print plan</button>
                  <button onClick={sharePlan} className="rounded-sm border border-gold px-4 py-2 text-xs font-display uppercase tracking-[0.15em] text-gold transition-colors hover:bg-gold hover:text-background">{shared ? "Link copied ✓" : "Share plan"}</button>
                </div>
              </div>
              {Object.entries(groups).map(([cat, items]) => (
                <details key={cat} open className="gorilla-card group rounded-sm p-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between">
                    <span className="font-display text-lg text-foreground">{CATEGORY_LABEL[cat] ?? cat} <span className="text-sm text-foreground/60">({items.length})</span></span>
                    <span className="text-sm text-foreground/80">{money(items.filter((i) => !i.have).reduce((a, b) => a + b.cost, 0))}</span>
                  </summary>
                  <ul className="mt-3 flex flex-col gap-2">
                    {items.map((l) => (
                      <li key={l.id} className={`flex items-start justify-between gap-3 text-sm ${l.have ? "text-foreground/50" : "text-foreground/90"}`}>
                        <span className="min-w-0">
                          {l.name} <span className="text-foreground/60">· {fmtAmount(l.grams)}{l.packages ? ` (${l.packages} × ${l.label})` : ""}</span>
                          {l.source === "estimate" && <span className="ml-1 rounded-sm border border-line px-1 text-[9px] uppercase text-foreground/60">est.</span>}
                          {l.have && <span className="ml-1 text-[10px] text-emerald-400">have</span>}
                        </span>
                        <span className="shrink-0">{l.have ? "—" : money(l.cost)}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
              <p className="text-xs leading-relaxed text-foreground/65">
                &ldquo;est.&rdquo; marks a price we estimated because Statistics Canada does not publish one for that item. Unmarked prices are Ontario averages, shifted by the price level you picked (a rough tier, not your store&apos;s shelf prices).
                Meat and some produce are priced by weight; everything else by the package you would buy.
              </p>
            </section>
          )}
        </>
      )}
    </div>
  );
}
