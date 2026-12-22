import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { findLdRecipe, parseLdRecipe } from "../../planner/lib/recipeImport";

// POST { url } -> { ok, recipe: ParsedRecipe } | { ok:false, error }
//
// Fetches ONE public recipe page the user pasted and reads its schema.org Recipe data (what Google reads for
// recipe cards). Guarded against server-side request forgery: https only, no IP-literal or internal hostnames,
// every resolved address must be public, redirects re-checked at each hop, tight size and time limits.
// Nothing is stored. The request carries no cookies and no user information.

export const maxDuration = 15;

const UA = "GorillaFuelRecipeImport/1.0 (+https://www.gorillafuel.ca)";
const MAX_BYTES = 1_500_000;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 20;
}

function privateV4(a: string): boolean {
  const [p, q] = a.split(".").map(Number);
  return p === 10 || p === 127 || p === 0 || (p === 169 && q === 254) || (p === 172 && q >= 16 && q <= 31) || (p === 192 && q === 168) || (p === 100 && q >= 64 && q <= 127) || p >= 224;
}
function privateAddr(a: string): boolean {
  const v = isIP(a);
  if (v === 4) return privateV4(a);
  if (v === 6) {
    const l = a.toLowerCase();
    if (l === "::1" || l === "::" || l.startsWith("fe8") || l.startsWith("fe9") || l.startsWith("fea") || l.startsWith("feb") || l.startsWith("fc") || l.startsWith("fd")) return true;
    const m = l.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    return m ? privateV4(m[1]) : false;
  }
  return true;
}

async function assertPublic(u: URL): Promise<string | null> {
  if (u.protocol !== "https:") return "Only https links are supported.";
  if (u.username || u.password) return "That link is not supported.";
  if (u.port && u.port !== "443") return "That link is not supported.";
  const host = u.hostname.toLowerCase();
  if (isIP(host) || host === "localhost" || !host.includes(".") || host.endsWith(".local") || host.endsWith(".internal")) return "That link is not supported.";
  try {
    const addrs = await lookup(host, { all: true });
    if (!addrs.length || addrs.some((x) => privateAddr(x.address))) return "That link is not supported.";
  } catch {
    return "We could not reach that site.";
  }
  return null;
}

async function readCapped(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) { await reader.cancel(); break; }
    chunks.push(value);
  }
  return new TextDecoder("utf-8").decode(Buffer.concat(chunks));
}

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  if (rateLimited(ip)) return Response.json({ ok: false, error: "Too many imports this hour. Try again later, or paste the recipe text instead." }, { status: 429 });

  let raw = "";
  try { raw = String(((await req.json()) as { url?: unknown }).url ?? "").trim(); } catch { /* fallthrough */ }
  let url: URL;
  try { url = new URL(raw); } catch { return Response.json({ ok: false, error: "That does not look like a link." }, { status: 400 }); }

  try {
    let res: Response | null = null;
    for (let hop = 0; hop < 4; hop++) {
      const bad = await assertPublic(url);
      if (bad) return Response.json({ ok: false, error: bad }, { status: 400 });
      res = await fetch(url, { redirect: "manual", headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml" }, signal: AbortSignal.timeout(8000) });
      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) { url = new URL(res.headers.get("location")!, url); res = null; continue; }
      break;
    }
    if (!res) return Response.json({ ok: false, error: "That link redirected too many times." }, { status: 400 });
    if (!res.ok) return Response.json({ ok: false, error: `The site answered with an error (${res.status}). Paste the recipe text instead.` }, { status: 400 });
    if (!/html/i.test(res.headers.get("content-type") ?? "")) return Response.json({ ok: false, error: "That link is not a web page." }, { status: 400 });

    const html = await readCapped(res);
    const blocks = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
    for (const b of blocks) {
      try {
        const ld = findLdRecipe(JSON.parse(b.trim()));
        if (ld) return Response.json({ ok: true, recipe: parseLdRecipe(ld) });
      } catch { /* try the next block */ }
    }
    return Response.json({ ok: false, error: "That page does not publish structured recipe data. Paste the ingredients and method as text instead." }, { status: 422 });
  } catch {
    return Response.json({ ok: false, error: "We could not read that page. Paste the recipe text instead." }, { status: 502 });
  }
}
