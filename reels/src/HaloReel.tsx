import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, Series } from "remotion";
import { loadFont as loadBarlow } from "@remotion/google-fonts/Barlow";
import { GOLD, Gold, Logo, Rise, headline } from "./ProduceReel";

const { fontFamily: BODY } = loadBarlow("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });

const TEXT = "#f4f2ec";
const BAD = "#e5604d";
const GOOD = "#64cf86";
const HOOK = 84;
const ITEM = 78;
const END = 105;

type Item = { photo: string; name: string; score: number; soldAs: string; inside: string; swap: string; swapScore: number };

// Sugar and fat figures are read from the Canadian packs (Open Food Facts label photos, checked 2026-12-01).
// Scores and swaps are the site's own Stay Away list (app/intel/lib/products.ts).
const ITEMS: Item[] = [
  { photo: "pack-harvest.jpg", name: "Quaker Harvest Crunch", score: 35, soldAs: "Granola", inside: "23 g sugar per cup. Front label: high in saturated fat", swap: "Kind Dark Chocolate Nuts & Sea Salt", swapScore: 71 },
  { photo: "pack-vitwater.jpg", name: "Vitamin Water XXX", score: 32, soldAs: "Nutrient enhanced water", inside: "32 g sugar in one 591 mL bottle", swap: "Bubly Sparkling Water", swapScore: 82 },
  { photo: "pack-activia.jpg", name: "Activia Strawberry Lactose Free", score: 35, soldAs: "Probiotics for your gut health", inside: "10 g sugar per 1/2 cup (115 g)", swap: "Liberté Greek Yogurt Plain", swapScore: 91 },
];

export const HALO_FRAMES = HOOK + ITEM * ITEMS.length + END;

const label: React.CSSProperties = { fontFamily: BODY, fontWeight: 700, letterSpacing: 6, fontSize: 34 };

const Scene: React.FC<{ len: number; first?: boolean; children: React.ReactNode }> = ({ len, first = false, children }) => {
  const frame = useCurrentFrame();
  const fade = first
    ? interpolate(frame, [len - 8, len], [1, 0], { extrapolateLeft: "clamp" })
    : interpolate(frame, [0, 8, len - 8, len], [0, 1, 1, 0]);
  return (
    <AbsoluteFill style={{ opacity: fade, background: "#0b0b0c" }}>
      <Logo />
      {children}
    </AbsoluteFill>
  );
};

const PhotoBand: React.FC<{ src: string }> = ({ src }) => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, ITEM], [1.0, 1.06]);
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 190, height: 640, borderRadius: 26, overflow: "hidden", border: "2px solid #2d2d31", background: "#161618" }}>
      <Img src={staticFile(src)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", filter: "blur(30px) brightness(0.45)", transform: "scale(1.3)" }} />
      <Img src={staticFile(src)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", transform: `scale(${zoom})` }} />
      <div style={{ position: "absolute", right: 16, bottom: 10, fontFamily: BODY, fontSize: 22, color: "rgba(244,242,236,0.7)" }}>Photo: Open Food Facts contributors, CC BY-SA</div>
    </div>
  );
};

const ItemScene: React.FC<{ item: Item }> = ({ item }) => (
  <Scene len={ITEM}>
    <PhotoBand src={item.photo} />
    <div style={{ position: "absolute", left: 70, right: 70, top: 860 }}>
      <Rise delay={2}><div style={{ ...headline, fontSize: 66 }}>{item.name.toUpperCase()}</div></Rise>
      <Rise delay={6}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 24, marginTop: 14 }}>
          <span style={{ ...headline, fontSize: 150, color: BAD }}>{item.score}</span>
          <span style={{ ...label, color: "#9a978e" }}>GORILLA SCORE</span>
        </div>
      </Rise>
      <Rise delay={14}>
        <div style={{ marginTop: 24, borderTop: "2px solid #2d2d31", paddingTop: 22 }}>
          <div style={{ ...label, color: "#9a978e" }}>SOLD AS</div>
          <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 56, color: TEXT, marginTop: 4 }}>{item.soldAs}</div>
        </div>
      </Rise>
      <Rise delay={24}>
        <div style={{ marginTop: 24 }}>
          <div style={{ ...label, color: BAD }}>INSIDE</div>
          <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 56, color: TEXT, marginTop: 4, lineHeight: 1.1 }}>{item.inside}</div>
        </div>
      </Rise>
    </div>
    <div style={{ position: "absolute", left: 70, right: 70, bottom: 120 }}>
      <Rise delay={36}>
        <div style={{ background: "rgba(20,20,22,0.9)", border: `3px solid ${GOOD}`, borderRadius: 22, padding: "18px 30px", display: "flex", alignItems: "center", gap: 24 }}>
          <span style={{ fontFamily: BODY, fontWeight: 700, fontSize: 56, color: GOOD }}>{item.swapScore}</span>
          <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 38, color: TEXT, lineHeight: 1.15 }}>
            <span style={{ color: "#9a978e", fontSize: 30, display: "block", letterSpacing: 4 }}>BETTER SWAP</span>
            {item.swap}
          </div>
        </div>
      </Rise>
    </div>
  </Scene>
);

export const HaloReel: React.FC = () => (
  <Series>
    <Series.Sequence durationInFrames={HOOK}>
      <Scene len={HOOK} first>
        <div style={{ position: "absolute", left: 70, right: 70, top: 640 }}>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 112 }}>THE FRONT</div></Rise>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 112 }}>OF THE BOX</div></Rise>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 112, color: GOLD, marginBottom: 36 }}>IS AN AD.</div></Rise>
          <Rise delay={-30}><div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 44, color: "#cfc9b8" }}>Three popular products, checked against the label.</div></Rise>
        </div>
      </Scene>
    </Series.Sequence>
    {ITEMS.map((it) => (
      <Series.Sequence key={it.name} durationInFrames={ITEM}>
        <ItemScene item={it} />
      </Series.Sequence>
    ))}
    <Series.Sequence durationInFrames={END}>
      <AbsoluteFill style={{ background: "#0b0b0c" }}>
        <Logo />
        <div style={{ position: "absolute", left: 70, right: 70, top: 560 }}>
          <Rise delay={4}><div style={{ ...headline, fontSize: 100 }}>SCAN IT</div></Rise>
          <Rise delay={10}><div style={{ ...headline, fontSize: 100, color: GOLD, marginBottom: 36 }}>BEFORE YOU BUY.</div></Rise>
          <Rise delay={20}><div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 46, color: TEXT, lineHeight: 1.3 }}>
            Scores come from the ingredients and nutrition label, not the brand. <Gold>Brands can't pay to change them.</Gold>
          </div></Rise>
        </div>
        <div style={{ position: "absolute", left: 70, right: 70, bottom: 190 }}>
          <Rise delay={40}><div style={{ fontFamily: BODY, fontWeight: 700, color: GOLD, fontSize: 52 }}>gorillafuel.ca/avoid</div></Rise>
        </div>
      </AbsoluteFill>
    </Series.Sequence>
  </Series>
);
