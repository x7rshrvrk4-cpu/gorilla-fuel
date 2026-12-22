import { AbsoluteFill, interpolate, useCurrentFrame, Series } from "remotion";
import { loadFont as loadBarlow } from "@remotion/google-fonts/Barlow";
import { GOLD, Gold, Rise, headline } from "./ProduceReel";
import { Scene, Pill, bandColor, label } from "./HolidayScoredReel";

const { fontFamily: BODY } = loadBarlow("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });

const TEXT = "#f4f2ec";
const MUTED = "#9a978e";

const HOOK = 90;
const LIST = 225;
const TAKE = 90;
const END = 105;
export const HOLIDAY_BOARD_FRAMES = HOOK + LIST + LIST + TAKE + END;

type Item = { rank: number; item: string; product: string; score: number };

// One real product per item, scores as returned by the live Gorilla Fuel search on 2026-12-21.
// Scores vary by brand (cheddar ranged 37-53 across brands), so each row names the product scored.
const TOP: Item[] = [
  { rank: 1, item: "Almonds", product: "Dan-D-Pak", score: 90 },
  { rank: 2, item: "Red grapes", product: "Organic seedless", score: 90 },
  { rank: 3, item: "Hummus", product: "Fontaine Santé, traditional", score: 88 },
  { rank: 4, item: "Walnuts", product: "Kirkland Signature", score: 79 },
  { rank: 5, item: "Baguette", product: "Sobeys, white", score: 71 },
  { rank: 6, item: "Dark chocolate", product: "Taste of Nature, sea salt", score: 67 },
  { rank: 7, item: "Goat cheese", product: "Western Family", score: 66 },
  { rank: 8, item: "Pistachios", product: "Joes Tasty Travels, dry roasted", score: 64 },
  { rank: 9, item: "Green olives", product: "Analthia", score: 63 },
  { rank: 10, item: "Water crackers", product: "Signature Select, cracked pepper", score: 62 },
];
const BOTTOM: Item[] = [
  { rank: 11, item: "Prosciutto", product: "Columbus, sliced", score: 58 },
  { rank: 12, item: "Kalamata olives", product: "Krinos", score: 57 },
  { rank: 13, item: "Genoa salami", product: "San Marco", score: 54 },
  { rank: 14, item: "Aged cheddar", product: "Cracker Barrel", score: 53 },
  { rank: 15, item: "Double cream brie", product: "Fromage d'Affinois", score: 53 },
  { rank: 16, item: "Blue cheese", product: "Castello Danois", score: 47 },
  { rank: 17, item: "Dried figs", product: "Yupik", score: 45 },
  { rank: 18, item: "Honey", product: "Kirkland Signature", score: 45 },
  { rank: 19, item: "Fig jam", product: "Tamam", score: 45 },
  { rank: 20, item: "Dill pickles", product: "Strub's, whole", score: 42 },
];

const Row: React.FC<{ it: Item; delay: number }> = ({ it, delay }) => {
  const frame = useCurrentFrame();
  const grow = interpolate(frame, [delay + 4, delay + 26], [0, it.score], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const color = bandColor(it.score);
  return (
    <Rise delay={delay}>
      <div style={{ marginTop: 20 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
          <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 34, color: GOLD, width: 52 }}>{it.rank}</div>
          <div style={{ flex: 1, fontFamily: BODY, fontWeight: 700, fontSize: 38, color: TEXT, lineHeight: 1.05 }}>
            {it.item}
            <span style={{ fontWeight: 400, fontSize: 26, color: MUTED, marginLeft: 14 }}>{it.product}</span>
          </div>
          <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 54, color }}>{Math.round(grow)}</div>
        </div>
        <div style={{ height: 12, borderRadius: 6, background: "#1c1c1f", overflow: "hidden", marginTop: 6, marginLeft: 70 }}>
          <div style={{ width: `${grow}%`, height: "100%", borderRadius: 6, background: color }} />
        </div>
      </div>
    </Rise>
  );
};

const ListScene: React.FC<{ kicker: string; items: Item[] }> = ({ kicker, items }) => (
  <Scene len={LIST}>
    <div style={{ position: "absolute", left: 70, right: 70, top: 330 }}>
      <Rise delay={0}><div style={{ ...label, color: GOLD }}>{kicker}</div></Rise>
      {items.map((it, i) => (
        <Row key={it.rank} it={it} delay={6 + i * 9} />
      ))}
      <Rise delay={6 + items.length * 9}>
        <div style={{ fontFamily: BODY, fontWeight: 400, fontSize: 26, color: MUTED, marginTop: 34, lineHeight: 1.3 }}>
          One real product per item. Scores vary by brand. Gorilla Score out of 100.
        </div>
      </Rise>
    </div>
  </Scene>
);

export const HolidayBoardReel: React.FC = () => (
  <Series>
    <Series.Sequence durationInFrames={HOOK}>
      <Scene len={HOOK} first>
        <div style={{ position: "absolute", left: 70, right: 70, top: 600 }}>
          <Pill text="HOLIDAY BOARD" delay={-30} />
          <Rise delay={-30}><div style={{ ...headline, fontSize: 108, marginTop: 34 }}>THE CHARCUTERIE</div></Rise>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 108, color: GOLD, marginBottom: 36 }}>BOARD, RANKED.</div></Rise>
          <Rise delay={-30}><div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 44, color: "#cfc9b8", lineHeight: 1.25 }}>20 things on a board, scored from healthiest down.</div></Rise>
        </div>
      </Scene>
    </Series.Sequence>
    <Series.Sequence durationInFrames={LIST}><ListScene kicker="HEALTHIEST: 1 TO 10" items={TOP} /></Series.Sequence>
    <Series.Sequence durationInFrames={LIST}><ListScene kicker="THE REST: 11 TO 20" items={BOTTOM} /></Series.Sequence>
    <Series.Sequence durationInFrames={TAKE}>
      <Scene len={TAKE}>
        <div style={{ position: "absolute", left: 70, right: 70, top: 620 }}>
          <Rise delay={2}><div style={{ ...headline, fontSize: 100 }}>BUILD IT AROUND</div></Rise>
          <Rise delay={8}><div style={{ ...headline, fontSize: 100, color: GOLD, marginBottom: 36 }}>NUTS, GRAPES, HUMMUS.</div></Rise>
          <Rise delay={20}><div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 46, color: "#cfc9b8", lineHeight: 1.3 }}>Nothing on a board scores poor. Dried fruit, jam and pickles trail on sugar and salt.</div></Rise>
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
          <Rise delay={40}><div style={{ fontFamily: BODY, fontWeight: 700, color: GOLD, fontSize: 52 }}>gorillafuel.ca</div></Rise>
        </div>
      </Scene>
    </Series.Sequence>
  </Series>
);
