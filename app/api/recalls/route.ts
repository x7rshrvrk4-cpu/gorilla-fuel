import { NextRequest, NextResponse } from "next/server";
import { recallsForBarcode, normBarcode, type RecallHit } from "../../lib/recallMatch";

export const runtime = "nodejs";

const OPENFDA_BASE = "https://api.fda.gov/food/enforcement.json";

/** US (openFDA) enforcement report. Shown ONLY when its product description contains this exact barcode. */
export type RecallNotice = {
  productDescription: string;
  reason: string;
  classification: string;
  status: string;
  recallInitiationDate: string;
  stateOrCountry: string;
  url: string;
};

export type RecallsResponse = { ca: RecallHit[]; recalls: RecallNotice[] };

async function usByBarcode(brand: string | null, barcode: string): Promise<RecallNotice[]> {
  const k = normBarcode(barcode);
  if (!brand || k.length < 8) return [];
  try {
    const url = new URL(OPENFDA_BASE);
    url.searchParams.set("search", `product_description:"${brand.replace(/["\\]/g, "").slice(0, 60)}"+AND+status:"Ongoing"`);
    url.searchParams.set("limit", "100");
    const res = await fetch(url.toString(), { headers: { Accept: "application/json" }, next: { revalidate: 3600 } });
    if (!res.ok) return []; // openFDA answers 404 when nothing matches: that is "no recalls", not an error.
    const data = await res.json();
    const results: Record<string, string>[] = data?.results ?? [];
    return results
      // Barcode must appear in the notice's own description (digits only, spacing ignored).
      .filter((r) => (r.product_description || "").replace(/\D/g, "").includes(k))
      .slice(0, 3)
      .map((r) => ({
        productDescription: r.product_description || "",
        reason: r.reason_for_recall || "",
        classification: r.classification || "",
        status: r.status || "",
        recallInitiationDate: r.recall_initiation_date || "",
        stateOrCountry: r.distribution_pattern || r.state || "",
        url: "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts",
      }));
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const barcode = req.nextUrl.searchParams.get("barcode") ?? "";
  const brand = req.nextUrl.searchParams.get("brand");
  const ca = recallsForBarcode(barcode);
  const recalls = await usByBarcode(brand, barcode);
  return NextResponse.json({ ca, recalls } satisfies RecallsResponse, {
    headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" },
  });
}
