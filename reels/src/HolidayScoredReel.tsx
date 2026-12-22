import { AbsoluteFill, interpolate, useCurrentFrame, Series } from "remotion";
import { loadFont as loadBarlow } from "@remotion/google-fonts/Barlow";
import { GOLD, Gold, Logo, Rise, headline } from "./ProduceReel";

const { fontFamily: BODY } = loadBarlow("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });

const TEXT = "#f4f2ec";
const MUTED = "#9a978e";

const HOOK = 90;
const BARS = 195;
const TAKE = 90;
const END = 105;
export const HOLIDAY_SCORED_FRAMES = HOOK + BARS + TAKE + END;

// Gorilla Score bands (scoring.ts gradeFromScore): Poor 0-39, Moderate 40-64, Good 65-84, Excellent 85-100.
export const bandColor = (s: number) => (s >= 85 ? "#64cf86" : s >= 65 ? "#a7d86a" : s >= 40 ? GOLD : "#e0645c");

type Row = { name: string; sub: string; score: number };

type Cfg = {
  pill: string;
  hook: [string, string];
  hookSub: string;
  barsKicker: string;
  rows: Row[];
  footnote: string;
  take: [string, string];
  takeSub: string;
  cta: string;
};

export const label: React.CSSProperties = { fontFamily: BODY, fontWeight: 700, letterSpacing: 6, fontSize: 32 };

// Two layers of falling snow: small fast flakes and larger slow ones, with sideways drift.
export const Snow: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: 90 }, (_, i) => {
        const big = i % 4 === 0;
        const size = big ? 12 + ((i * 7) % 9) : 5 + ((i * 5) % 6);
        const x = (i * 83) % 1080;
        const speed = big ? 1.6 + ((i * 3) % 5) / 5 : 2.8 + ((i * 11) % 10) / 4;
        const y = ((frame * speed + i * 197) % 2080) - 100;
        const drift = Math.sin((frame + i * 19) / (big ? 34 : 22)) * (big ? 34 : 20);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x + drift,
              top: y,
              width: size,
              height: size,
              borderRadius: "50%",
              background: "#fff",
              opacity: big ? 0.4 : 0.7,
              filter: big ? "blur(1.5px)" : undefined,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

export const Scene: React.FC<{ len: number; first?: boolean; children: React.ReactNode }> = ({ len, first = false, children }) => {
  const frame = useCurrentFrame();
  const fade = first
    ? interpolate(frame, [len - 8, len], [1, 0], { extrapolateLeft: "clamp" })
    : interpolate(frame, [0, 8, len - 8, len], [0, 1, 1, 0]);
  return (
    <AbsoluteFill style={{ opacity: fade, background: "linear-gradient(180deg, #08090d 0%, #101319 55%, #14100c 100%)" }}>
      <Snow />
      <Logo />
      {children}
    </AbsoluteFill>
  );
};

export const Pill: React.FC<{ text: string; delay: number }> = ({ text, delay }) => (
  <Rise delay={delay}>
    <div style={{ display: "inline-block", border: `3px solid ${GOLD}`, borderRadius: 40, padding: "8px 26px", ...label, color: GOLD, fontSize: 30 }}>{text}</div>
  </Rise>
);

const ScoreBar: React.FC<{ row: Row; delay: number }> = ({ row, delay }) => {
  const frame = useCurrentFrame();
  const grow = interpolate(frame, [delay + 6, delay + 34], [0, row.score], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const shown = Math.round(grow);
  const color = bandColor(row.score);
  return (
    <Rise delay={delay}>
      <div style={{ marginTop: 34 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 24 }}>
          <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 42, color: TEXT, lineHeight: 1.1 }}>
            {row.name}
            <div style={{ fontWeight: 400, fontSize: 28, color: MUTED, marginTop: 4 }}>{row.sub}</div>
          </div>
          <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 64, color }}>{shown}</div>
        </div>
        <div style={{ height: 22, borderRadius: 11, background: "#1c1c1f", overflow: "hidden", marginTop: 10 }}>
          <div style={{ width: `${grow}%`, height: "100%", borderRadius: 11, background: color }} />
        </div>
      </div>
    </Rise>
  );
};

const Reel = (cfg: Cfg): React.FC => {
  const C: React.FC = () => (
    <Series>
      <Series.Sequence durationInFrames={HOOK}>
        <Scene len={HOOK} first>
          <div style={{ position: "absolute", left: 70, right: 70, top: 600 }}>
            <Pill text={cfg.pill} delay={-30} />
            <Rise delay={-30}><div style={{ ...headline, fontSize: 112, marginTop: 34 }}>{cfg.hook[0]}</div></Rise>
            <Rise delay={-30}><div style={{ ...headline, fontSize: 112, color: GOLD, marginBottom: 36 }}>{cfg.hook[1]}</div></Rise>
            <Rise delay={-30}><div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 44, color: "#cfc9b8", lineHeight: 1.25 }}>{cfg.hookSub}</div></Rise>
          </div>
        </Scene>
      </Series.Sequence>

      <Series.Sequence durationInFrames={BARS}>
        <Scene len={BARS}>
          <div style={{ position: "absolute", left: 70, right: 70, top: 400 }}>
            <Rise delay={0}><div style={{ ...label, color: GOLD }}>{cfg.barsKicker}</div></Rise>
            {cfg.rows.map((r, i) => (
              <ScoreBar key={r.name} row={r} delay={8 + i * 14} />
            ))}
            <Rise delay={8 + cfg.rows.length * 14 + 4}>
              <div style={{ fontFamily: BODY, fontWeight: 400, fontSize: 28, color: MUTED, marginTop: 44, lineHeight: 1.3 }}>{cfg.footnote}</div>
            </Rise>
          </div>
        </Scene>
      </Series.Sequence>

      <Series.Sequence durationInFrames={TAKE}>
        <Scene len={TAKE}>
          <div style={{ position: "absolute", left: 70, right: 70, top: 620 }}>
            <Rise delay={2}><div style={{ ...headline, fontSize: 104 }}>{cfg.take[0]}</div></Rise>
            <Rise delay={8}><div style={{ ...headline, fontSize: 104, color: GOLD, marginBottom: 36 }}>{cfg.take[1]}</div></Rise>
            <Rise delay={20}><div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 46, color: "#cfc9b8", lineHeight: 1.3 }}>{cfg.takeSub}</div></Rise>
          </div>
        </Scene>
      </Series.Sequence>

      <Series.Sequence durationInFrames={END}>
        <Scene len={END + 8}>
          <div style={{ position: "absolute", left: 70, right: 70, top: 540 }}>
            <Rise delay={4}><div style={{ ...headline, fontSize: 100 }}>HAPPY HOLIDAYS</div></Rise>
            <Rise delay={10}><div style={{ ...headline, fontSize: 100, color: GOLD, marginBottom: 36 }}>FROM GORILLA FUEL.</div></Rise>
            <Rise delay={20}><div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 46, color: TEXT, lineHeight: 1.3 }}>
              Free, no account. <Gold>Scan it or search it.</Gold>
            </div></Rise>
          </div>
          <div style={{ position: "absolute", left: 70, right: 70, bottom: 190 }}>
            <Rise delay={40}><div style={{ fontFamily: BODY, fontWeight: 700, color: GOLD, fontSize: 52 }}>{cfg.cta}</div></Rise>
          </div>
        </Scene>
      </Series.Sequence>
    </Series>
  );
  return C;
};

// Scores below are what the live site returned on 2026-12-21 (api/wines wineScore; api/search gorilla_score).
export const HolidayWineReel = Reel({
  pill: "HOLIDAY WINE",
  hook: ["SWEET OR DRY,", "SCORED."],
  hookSub: "Real LCBO bottles, scored on sugar, calories and additives per pour.",
  barsKicker: "GORILLA SCORE, PER 148 mL POUR",
  rows: [
    { name: "Contarini Brut Prosecco Superiore", sub: "Sparkling, 11.5%", score: 89 },
    { name: "Il Tralcetto Pinot Noir 2024", sub: "Red, 12.5%", score: 89 },
    { name: "Stratus Riesling Icewine", sub: "200 mL, 12.5%", score: 69 },
    { name: "Riesling Icewine 2023", sub: "375 mL, 9.6%", score: 59 },
    { name: "Hafner Queen of Sheba Late Harvest", sub: "Sweet dessert wine, 6.5%", score: 50 },
  ],
  footnote: "Scores from the Gorilla Fuel LCBO wine list. Sweeter wines carry more sugar per glass.",
  take: ["DRY BUBBLY", "BEATS DESSERT WINE."],
  takeSub: "On sugar and calories, per glass. Look up the bottle before you buy it.",
  cta: "gorillafuel.ca/alcohol",
});

export const HolidayFoodReel = Reel({
  pill: "HOLIDAY TABLE",
  hook: ["THE HOLIDAY", "TABLE, SCORED."],
  hookSub: "Real products from the Gorilla Fuel database, scored out of 100.",
  barsKicker: "GORILLA SCORE, OUT OF 100",
  rows: [
    { name: "Almonds", sub: "Dan-D-Pak", score: 90 },
    { name: "Roasted Yam & Sweet Potato With Fennel", sub: "Choices Market", score: 75 },
    { name: "Dark Chocolate And Sea Salt", sub: "Taste of Nature", score: 67 },
    { name: "Biscotti Pistachio Cranberry", sub: "DiBella", score: 29 },
    { name: "Chocolate Almonds", sub: "Rochef", score: 25 },
  ],
  footnote: "Scores as the Gorilla Fuel scanner returns them. Excellent 85+, Good 65-84, Moderate 40-64, Poor under 40.",
  take: ["SAME TABLE.", "SMARTER PICKS."],
  takeSub: "Scan any label at the store and see the score before it hits the cart.",
  cta: "gorillafuel.ca",
});
