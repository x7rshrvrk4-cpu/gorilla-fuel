"use client";

import { useState } from "react";
import { mealScore } from "../fitness/lib/recipes";
import type { RecipeMealType } from "../fitness/lib/recipes";
import { buildImported, parseRecipeText } from "./lib/recipeImport";
import type { ImportedRecipe, ParsedRecipe } from "./lib/recipeImport";
import { recipeCostPerServing, registerImported, priceMult, MEAL_ORDER } from "./lib/planner";

type Tab = "link" | "text" | "photo";
const money = (n: number) => `$${n.toFixed(2)}`;

export default function ImportPanel({ priceAdj, onSave }: { priceAdj: number; onSave: (imp: ImportedRecipe) => void }) {
  const [tab, setTab] = useState<Tab>("link");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [mealType, setMealType] = useState<RecipeMealType>("dinner");
  const [servings, setServings] = useState<number | null>(null);
  const [parsed, setParsed] = useState<ParsedRecipe | null>(null);
  const [preview, setPreview] = useState<ImportedRecipe | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [saved, setSaved] = useState(false);

  const reset = () => { setParsed(null); setPreview(null); setError(""); setSaved(false); };

  const present = (p: ParsedRecipe, mt: RecipeMealType, sv: number | null) => {
    setParsed(p); setSaved(false);
    const r = buildImported(p, mt, sv);
    if (!r.ok) { setPreview(null); setError(r.reason); return; }
    setError(""); setPreview(r.imported);
    // price/score preview needs the recipe known to the planner
    registerImported(r.imported.recipe, r.imported.items);
  };

  const readLink = async () => {
    reset(); setBusy("Reading the page…");
    try {
      const res = await fetch("/api/recipe-import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
      const j = await res.json();
      if (!j.ok) { setError(j.error ?? "We could not read that page."); return; }
      setServings(j.recipe.servings ?? null);
      present(j.recipe as ParsedRecipe, mealType, j.recipe.servings ?? null);
    } catch { setError("We could not reach the importer. Paste the recipe text instead."); }
    finally { setBusy(""); }
  };

  const readText = () => {
    reset();
    if (text.trim().length < 20) { setError("Paste the ingredients and method first."); return; }
    const p = parseRecipeText(text);
    setServings(p.servings);
    present(p, mealType, p.servings);
  };

  const readPhoto = async (file: File | undefined) => {
    if (!file) return;
    reset(); setBusy("Reading the photo… the first time can take a few seconds.");
    try {
      const { runIngredientOcr } = await import("../scan/lib/ocrIngredients");
      const out = await runIngredientOcr(file);
      setText(out.text);
      setTab("text");
      setError(out.text.trim().length < 20 ? "We could not read any text from that photo. Try a clearer, straight-on shot, or type it in." : "Check the text below and fix any misread lines, then press Read recipe.");
    } catch { setError("We could not read that photo. Try again, or paste the text."); }
    finally { setBusy(""); }
  };

  const reflow = (mt: RecipeMealType, sv: number | null) => { if (parsed) present(parsed, mt, sv); };

  const save = () => { if (!preview) return; onSave(preview); setSaved(true); };

  const mult = priceMult(priceAdj);
  const sc = preview ? mealScore(preview.recipe) : null;
  const cost = preview ? recipeCostPerServing(preview.recipe.id, mult) : null;
  const tabBtn = (t: Tab, label: string) => (
    <button type="button" onClick={() => setTab(t)} aria-pressed={tab === t} className={`rounded-full border px-3 py-1 text-xs ${tab === t ? "border-gold bg-gold/15 text-gold" : "border-line text-foreground/85 hover:border-gold/40"}`}>{label}</button>
  );

  return (
    <details className="gorilla-card rounded-sm p-4 print:hidden">
      <summary className="cursor-pointer list-none font-display text-lg tracking-wide text-gold">IMPORT A RECIPE ▾</summary>
      <div className="mt-3 flex flex-col gap-3">
        <p className="text-xs leading-relaxed text-foreground/75">
          Bring a recipe in from a web link, pasted text, or a photo. We price the ingredients we recognise, estimate its Meal Score, and you can drop it into any meal slot of your plan. It stays on your device.
        </p>
        <div className="flex flex-wrap gap-2">{tabBtn("link", "From a link")}{tabBtn("text", "Paste text")}{tabBtn("photo", "From a photo")}</div>

        {tab === "link" && (
          <div className="flex flex-col gap-2">
            <input id="import-url" type="url" inputMode="url" placeholder="https://… (a page with a recipe on it)" value={url} onChange={(e) => setUrl(e.target.value)} className="w-full rounded-sm border border-line bg-background px-3 py-2 text-sm text-foreground focus:border-gold focus:outline-none" />
            <button type="button" onClick={readLink} disabled={!url || !!busy} className="self-start rounded-sm border border-gold px-4 py-2 text-xs font-display uppercase tracking-[0.15em] text-gold hover:bg-gold hover:text-background disabled:opacity-50">Read recipe</button>
          </div>
        )}
        {tab === "text" && (
          <div className="flex flex-col gap-2">
            <textarea id="import-text" rows={8} placeholder={"Recipe name\nServes 4\n\nIngredients\n1 lb chicken breast\n2 cups broccoli\n...\n\nInstructions\n1. ..."} value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-sm border border-line bg-background px-3 py-2 text-sm text-foreground focus:border-gold focus:outline-none" />
            <button type="button" onClick={readText} disabled={!!busy} className="self-start rounded-sm border border-gold px-4 py-2 text-xs font-display uppercase tracking-[0.15em] text-gold hover:bg-gold hover:text-background disabled:opacity-50">Read recipe</button>
          </div>
        )}
        {tab === "photo" && (
          <div className="flex flex-col gap-2">
            <input id="import-photo" type="file" accept="image/*" onChange={(e) => readPhoto(e.target.files?.[0])} disabled={!!busy} className="text-xs text-foreground/85" />
            <p className="text-[11px] text-foreground/65">Photograph a printed or on-screen recipe. The text is read on your device and shown for you to correct before anything is priced.</p>
          </div>
        )}

        {busy && <p className="text-xs text-foreground/75">{busy}</p>}
        {error && <p className="rounded-sm border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">{error}</p>}

        {preview && sc != null && cost != null && (
          <div className="flex flex-col gap-3 rounded-sm border border-line p-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-lg leading-tight text-foreground">{preview.recipe.title}</p>
                <p className="text-xs text-foreground/75">
                  {preview.recipe.macros.calories} kcal · {preview.recipe.macros.protein} g protein per serving · about {money(cost)} / serving · Meal Score {sc} <span className="text-foreground/60">(partial)</span>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="flex items-center gap-2 text-xs text-foreground/80">Meal
                <select id="import-meal" value={mealType} onChange={(e) => { const m = e.target.value as RecipeMealType; setMealType(m); reflow(m, servings); }} className="rounded-sm border border-line bg-background px-2 py-1 text-xs text-foreground">
                  {MEAL_ORDER.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-2 text-xs text-foreground/80">Servings
                <input id="import-servings" type="number" min={1} max={12} value={servings ?? preview.recipe.servings} onChange={(e) => { const v = Math.max(1, Math.min(12, Number(e.target.value) || 1)); setServings(v); reflow(mealType, v); }} className="w-16 rounded-sm border border-line bg-background px-2 py-1 text-xs text-foreground" />
              </label>
            </div>
            {preview.servingsAssumed && <p className="text-[11px] text-amber-200">We did not find a serving count, so we assumed 4. Change it above if that is wrong, since cost and macros are per serving.</p>}
            <p className="text-xs text-foreground/80">Priced {preview.matched.length} of {preview.matched.length + preview.unmatched.length} ingredient lines.</p>
            <ul className="flex flex-col gap-1 text-xs text-foreground/80">
              {preview.matched.map((m, i) => <li key={i}>✓ {m.line} <span className="text-foreground/55">→ about {m.grams} g</span></li>)}
              {preview.unmatched.map((u, i) => <li key={`u${i}`} className="text-foreground/55">• {u} <span className="text-[10px] uppercase">not priced</span></li>)}
            </ul>
            <div className="flex items-center gap-3">
              <button type="button" onClick={save} disabled={saved} className="rounded-sm bg-gold px-4 py-2 text-xs font-display uppercase tracking-[0.15em] text-background hover:opacity-90 disabled:opacity-60">{saved ? "Saved ✓" : "Save to my recipes"}</button>
              {saved && <span className="text-xs text-foreground/75">Build a plan, then use it from &ldquo;My imported recipes&rdquo; below.</span>}
            </div>
          </div>
        )}
      </div>
    </details>
  );
}
