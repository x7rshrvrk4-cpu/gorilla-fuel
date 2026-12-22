import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, Series } from "remotion";
import { loadFont as loadBarlow } from "@remotion/google-fonts/Barlow";
import { GOLD, Gold, Logo, Rise, headline } from "./ProduceReel";

const { fontFamily: BODY } = loadBarlow("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });

const TEXT = "#f4f2ec";
const MUTED = "#9a978e";
const GOOD = "#64cf86";
const HOOK = 90;
const DAB = 96;
const COMPARE = 96;
const SHELF = 84;
const END = 105;

export const HOLIDAY_FRAMES = HOOK + DAB + COMPARE + SHELF + END;

// DAB Ultimate Light: read from the can (user's own photo, 2026-12): 130 calories, 3 g carbs per 500 mL, 4.0% alc./vol.
// Bud Light: brewer-published figures on the site's card (app/alcohol/lib/products.ts): 110 kcal, 6.6 g carbs per 355 mL.
// Per 100 mL is worked out from those: DAB 26 kcal / 0.6 g carbs, Bud Light 31 kcal / 1.9 g carbs.
const ROWS = [
  { name: "DAB Ultimate Light", size: "500 mL can", kcal: 26, carbs: 0.6, hero: true },
  { name: "Bud Light", size: "355 mL can", kcal: 31, carbs: 1.9, hero: false },
];
const MAX_KCAL = 31;
const MAX_CARBS = 1.9;

// The eight beers in the "Buy now" row on thebeerstore.ca's homepage (read 2026-12-10).
const FEATURED = ["Bud Light", "Miller Lite", "Molson Canadian", "Corona", "Heineken", "Moosehead Lager", "Stella Artois", "Guinness Pub Draught"];

const label: React.CSSProperties = { fontFamily: BODY, fontWeight: 700, letterSpacing: 6, fontSize: 32 };

const Snow: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: 36 }, (_, i) => {
        const size = 6 + ((i * 7) % 9);
        const x = (i * 97) % 1080;
        const speed = 2.2 + ((i * 13) % 10) / 4;
        const y = ((frame * speed + i * 211) % 2100) - 90;
        const drift = Math.sin((frame + i * 17) / 24) * 22;
        return (
          <div
            key={i}
            style={{ position: "absolute", left: x + drift, top: y, width: size, height: size, borderRadius: "50%", background: "#fff", opacity: 0.16 + ((i * 5) % 6) / 30 }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

const Scene: React.FC<{ len: number; first?: boolean; children: React.ReactNode }> = ({ len, first = false, children }) => {
  const frame = useCurrentFrame();
  const fade = first
    ? interpolate(frame, [len - 8, len], [1, 0], { extrapolateLeft: "clamp" })
    : interpolate(frame, [0, 8, len - 8, len], [0, 1, 1, 0]);
  return (
    <AbsoluteFill style={{ opacity: fade, background: "linear-gradient(180deg, #0b0b0c 0%, #12100c 100%)" }}>
      <Snow />
      <Logo />
      {children}
    </AbsoluteFill>
  );
};

const HolidayPill: React.FC<{ delay: number }> = ({ delay }) => (
  <Rise delay={delay}>
    <div style={{ display: "inline-block", border: `3px solid ${GOLD}`, borderRadius: 40, padding: "8px 26px", ...label, color: GOLD, fontSize: 30 }}>HOLIDAY STOCK-UP</div>
  </Rise>
);

const DabScene: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, DAB], [1.0, 1.05]);
  return (
    <Scene len={DAB}>
      <div style={{ position: "absolute", left: 70, right: 70, top: 170, height: 860, borderRadius: 26, overflow: "hidden", border: "2px solid #2d2d31", background: "#161618" }}>
        <Img src={staticFile("pack-dab-light.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", filter: "blur(32px) brightness(0.4)", transform: "scale(1.3)" }} />
        <Img src={staticFile("pack-dab-light.jpg")} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", transform: `scale(${zoom})` }} />
      </div>
      <div style={{ position: "absolute", left: 70, right: 70, top: 1070 }}>
        <Rise delay={2}><div style={{ ...headline, fontSize: 70 }}>DAB ULTIMATE LIGHT</div></Rise>
        <Rise delay={8}>
          <div style={{ display: "flex", gap: 56, marginTop: 20 }}>
            <div>
              <div style={{ ...headline, fontSize: 168, color: GOOD }}>130</div>
              <div style={{ ...label, color: MUTED }}>CALORIES</div>
            </div>
            <div>
              <div style={{ ...headline, fontSize: 168, color: GOOD }}>3<span style={{ fontSize: 80 }}> g</span></div>
              <div style={{ ...label, color: MUTED }}>CARBS</div>
            </div>
          </div>
        </Rise>
        <Rise delay={18}>
          <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 46, color: TEXT, marginTop: 28, lineHeight: 1.2 }}>
            One 500 mL can. 4.0% alcohol. <Gold>Numbers read off the can.</Gold>
          </div>
        </Rise>
      </div>
      <div style={{ position: "absolute", left: 70, bottom: 120 }}>
        <Rise delay={32}>
          <div style={{ background: "rgba(232,178,58,0.14)", border: `3px solid ${GOLD}`, borderRadius: 22, padding: "16px 30px", fontFamily: BODY, fontWeight: 700, fontSize: 44, color: GOLD, letterSpacing: 3 }}>
            NOW IN THE GORILLA FUEL SCANNER
          </div>
        </Rise>
      </div>
    </Scene>
  );
};

const Bar: React.FC<{ pct: number; hero: boolean; delay: number }> = ({ pct, hero, delay }) => {
  const frame = useCurrentFrame();
  const grow = interpolate(frame, [delay, delay + 24], [0, pct], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ height: 34, borderRadius: 17, background: "#1c1c1f", overflow: "hidden", flex: 1 }}>
      <div style={{ width: `${grow}%`, height: "100%", borderRadius: 17, background: hero ? GOOD : "#6b6a64" }} />
    </div>
  );
};

const CompareScene: React.FC = () => (
  <Scene len={COMPARE}>
    <div style={{ position: "absolute", left: 70, right: 70, top: 380 }}>
      <Rise delay={0}><div style={{ ...label, color: GOLD }}>SAME SHELF, PER 100 mL</div></Rise>
      <Rise delay={4}><div style={{ ...headline, fontSize: 92, marginTop: 12 }}>BIGGER CAN.</div></Rise>
      <Rise delay={8}><div style={{ ...headline, fontSize: 92, color: GOLD }}>LIGHTER BEER.</div></Rise>

      <div style={{ marginTop: 70 }}>
        <Rise delay={16}><div style={{ ...label, color: MUTED }}>CARBS</div></Rise>
        {ROWS.map((r, i) => (
          <Rise key={r.name + "c"} delay={20 + i * 6}>
            <div style={{ marginTop: 22 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: BODY, fontWeight: 700, fontSize: 44, color: r.hero ? TEXT : "#bdb9ad" }}>
                <span>{r.name} <span style={{ fontWeight: 400, fontSize: 32, color: MUTED }}>{r.size}</span></span>
                <span style={{ color: r.hero ? GOOD : "#bdb9ad" }}>{r.carbs} g</span>
              </div>
              <div style={{ display: "flex", marginTop: 8 }}><Bar pct={(r.carbs / MAX_CARBS) * 100} hero={r.hero} delay={24 + i * 6} /></div>
            </div>
          </Rise>
        ))}
      </div>

      <div style={{ marginTop: 56 }}>
        <Rise delay={40}><div style={{ ...label, color: MUTED }}>CALORIES</div></Rise>
        {ROWS.map((r, i) => (
          <Rise key={r.name + "k"} delay={44 + i * 6}>
            <div style={{ marginTop: 22 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: BODY, fontWeight: 700, fontSize: 44, color: r.hero ? TEXT : "#bdb9ad" }}>
                <span>{r.name}</span>
                <span style={{ color: r.hero ? GOOD : "#bdb9ad" }}>{r.kcal}</span>
              </div>
              <div style={{ display: "flex", marginTop: 8 }}><Bar pct={(r.kcal / MAX_KCAL) * 100} hero={r.hero} delay={48 + i * 6} /></div>
            </div>
          </Rise>
        ))}
      </div>

      <Rise delay={58}>
        <div style={{ fontFamily: BODY, fontWeight: 400, fontSize: 32, color: MUTED, marginTop: 52, lineHeight: 1.3 }}>
          Worked out from each can&apos;s figures: DAB 130 kcal and 3 g carbs per 500 mL, Bud Light 110 kcal and 6.6 g carbs per 355 mL. The DAB can is bigger, so its total calories are higher (130 vs 110).
        </div>
      </Rise>
    </div>
  </Scene>
);

const ShelfScene: React.FC = () => (
  <Scene len={SHELF}>
    <div style={{ position: "absolute", left: 70, right: 70, top: 440 }}>
      <Rise delay={0}><HolidayPill delay={0} /></Rise>
      <Rise delay={6}><div style={{ ...headline, fontSize: 96, marginTop: 28 }}>FEATURED AT</div></Rise>
      <Rise delay={10}><div style={{ ...headline, fontSize: 96, color: GOLD }}>THE BEER STORE.</div></Rise>
      <div style={{ marginTop: 56, display: "flex", flexWrap: "wrap", gap: 18 }}>
        {FEATURED.map((n, i) => (
          <Rise key={n} delay={18 + i * 3}>
            <div style={{ border: "2px solid #34343a", background: "rgba(24,24,27,0.85)", borderRadius: 16, padding: "12px 24px", fontFamily: BODY, fontWeight: 700, fontSize: 44, color: TEXT }}>{n}</div>
          </Rise>
        ))}
      </div>
      <Rise delay={48}>
        <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 46, color: "#cfc9b8", marginTop: 52, lineHeight: 1.25 }}>
          Search any of them on <Gold>gorillafuel.ca</Gold> for the numbers before the cart fills up.
        </div>
      </Rise>
    </div>
  </Scene>
);

export const HolidayReel: React.FC = () => (
  <Series>
    <Series.Sequence durationInFrames={HOOK}>
      <Scene len={HOOK} first>
        <div style={{ position: "absolute", left: 70, right: 70, top: 600 }}>
          <Rise delay={-30}><HolidayPill delay={-30} /></Rise>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 104, marginTop: 34 }}>SCAN THE CAN</div></Rise>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 104, color: GOLD }}>BEFORE</div></Rise>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 104, color: GOLD, marginBottom: 36 }}>THE CART.</div></Rise>
          <Rise delay={-30}><div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 44, color: "#cfc9b8" }}>One new beer in our scanner, and the real numbers off its label.</div></Rise>
        </div>
      </Scene>
    </Series.Sequence>
    <Series.Sequence durationInFrames={DAB}><DabScene /></Series.Sequence>
    <Series.Sequence durationInFrames={COMPARE}><CompareScene /></Series.Sequence>
    <Series.Sequence durationInFrames={SHELF}><ShelfScene /></Series.Sequence>
    <Series.Sequence durationInFrames={END}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, #0b0b0c 0%, #12100c 100%)" }}>
        <Snow />
        <Logo />
        <div style={{ position: "absolute", left: 70, right: 70, top: 520 }}>
          <Rise delay={4}><div style={{ ...headline, fontSize: 100 }}>HAPPY HOLIDAYS</div></Rise>
          <Rise delay={10}><div style={{ ...headline, fontSize: 100, color: GOLD, marginBottom: 36 }}>FROM GORILLA FUEL.</div></Rise>
          <Rise delay={20}><div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 46, color: TEXT, lineHeight: 1.3 }}>
            Scan any can or bottle and see what&apos;s in it. <Gold>Plan a safe ride home.</Gold>
          </div></Rise>
        </div>
        <div style={{ position: "absolute", left: 70, right: 70, bottom: 190 }}>
          <Rise delay={40}><div style={{ fontFamily: BODY, fontWeight: 700, color: GOLD, fontSize: 52 }}>gorillafuel.ca/alcohol</div></Rise>
        </div>
      </AbsoluteFill>
    </Series.Sequence>
  </Series>
);
