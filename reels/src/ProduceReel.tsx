import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Series } from "remotion";
import { loadFont as loadArchivo } from "@remotion/google-fonts/ArchivoBlack";
import { loadFont as loadBarlow } from "@remotion/google-fonts/Barlow";

const { fontFamily: DISPLAY } = loadArchivo("normal", { weights: ["400"], subsets: ["latin"] });
const { fontFamily: BODY } = loadBarlow("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });

export const GOLD = "#e8b23a";
const TEXT = "#f4f2ec";
export const SCENE = 96;

export const headline: React.CSSProperties = { fontFamily: DISPLAY, color: TEXT, fontSize: 104, lineHeight: 1.0, letterSpacing: -2 };

export const Logo: React.FC = () => (
  <div style={{ position: "absolute", top: 70, left: 70, display: "flex", alignItems: "center", gap: 18 }}>
    <Img src={staticFile("gorilla-logo.jpg")} style={{ width: 76, height: 76, borderRadius: 16 }} />
    <span style={{ fontFamily: BODY, fontWeight: 700, letterSpacing: 8, color: GOLD, fontSize: 34 }}>GORILLA FUEL</span>
  </div>
);

export const Rise: React.FC<{ delay: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ delay, children, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 16, stiffness: 120, mass: 0.8 } });
  return <div style={{ opacity: Math.max(0, Math.min(1, s)), transform: `translateY(${interpolate(s, [0, 1], [30, 0])}px)`, ...style }}>{children}</div>;
};

export const Pill: React.FC<{ children: React.ReactNode; delay: number }> = ({ children, delay }) => (
  <Rise delay={delay}>
    <div style={{ display: "inline-block", background: "rgba(20,20,22,0.88)", border: `3px solid ${GOLD}`, borderRadius: 22, padding: "14px 30px", fontFamily: BODY, fontWeight: 700, fontSize: 44, color: TEXT }}>
      {children}
    </div>
  </Rise>
);

export const Gold: React.FC<{ children: React.ReactNode }> = ({ children }) => <span style={{ color: GOLD }}>{children}</span>;

const useFade = (noFadeIn = false) => {
  const frame = useCurrentFrame();
  return noFadeIn ? interpolate(frame, [SCENE - 8, SCENE], [1, 0], { extrapolateLeft: "clamp" }) : interpolate(frame, [0, 8, SCENE - 8, SCENE], [0, 1, 1, 0]);
};

/** Full-photo scene with a slow zoom and a dark band for the headline. */
export const PhotoScene: React.FC<{ src: string; pos?: string; top?: boolean; first?: boolean; children: React.ReactNode }> = ({ src, pos = "50% 40%", top = false, first = false, children }) => {
  const frame = useCurrentFrame();
  const fade = useFade(first);
  const zoom = interpolate(frame, [0, SCENE], [1.0, 1.1]);
  return (
    <AbsoluteFill style={{ opacity: fade, background: "#0b0b0c" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: pos }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: top ? "linear-gradient(180deg, rgba(10,8,5,0.94) 0%, rgba(10,8,5,0.86) 34%, rgba(10,8,5,0) 56%)" : "linear-gradient(180deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0) 46%, rgba(10,8,5,0.9) 80%, rgba(10,8,5,0.96) 100%)" }} />
      <Logo />
      {children}
    </AbsoluteFill>
  );
};

/** Live-screenshot scene: the card pans slowly from top to bottom over a blurred backdrop. */
export const CardScene: React.FC<{ src: string; bg: string; aspect: number; kicker: string; line1: string; line2: string; note: string }> = ({ src, bg, aspect, kicker, line1, line2, note }) => {
  const frame = useCurrentFrame();
  const fade = useFade();
  const W = 860;
  const H = 1010;
  const full = W * aspect;
  const travel = Math.max(0, full - H);
  const y = interpolate(frame, [14, SCENE - 14], [0, -travel], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: fade, background: "#0b0b0c" }}>
      <AbsoluteFill>
        <Img src={staticFile(bg)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "blur(40px) brightness(0.26)", transform: "scale(1.2)" }} />
      </AbsoluteFill>
      <Logo />
      <div style={{ position: "absolute", left: 110, top: 190, width: W, height: H, borderRadius: 26, overflow: "hidden", boxShadow: "0 40px 90px rgba(0,0,0,0.7)", border: "2px solid #2d2d31", background: "#f7f1e1" }}>
        <Img src={staticFile(src)} style={{ width: W, display: "block", transform: `translateY(${y}px)` }} />
      </div>
      <div style={{ position: "absolute", left: 70, right: 70, top: 1250 }}>
        <Rise delay={4}><div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 40, letterSpacing: 6, color: GOLD, marginBottom: 10 }}>{kicker}</div></Rise>
        <Rise delay={8}><div style={{ ...headline, fontSize: 90 }}>{line1}</div></Rise>
        <Rise delay={16}><div style={{ ...headline, fontSize: 90, color: GOLD }}>{line2}</div></Rise>
        <Rise delay={28}><div style={{ fontFamily: BODY, color: "#cfc9b8", fontSize: 38, marginTop: 18 }}>{note}</div></Rise>
      </div>
    </AbsoluteFill>
  );
};

export const ProduceReel: React.FC = () => (
  <Series>
    {/* 1. hook: a striking first frame, text already on screen at frame 0 */}
    <Series.Sequence durationInFrames={SCENE}>
      <PhotoScene src="scene-blue-macro.jpg" pos="50% 40%" first>
        <div style={{ position: "absolute", left: 70, right: 70, bottom: 200 }}>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 118 }}>WHAT'S</div></Rise>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 118 }}>ACTUALLY</div></Rise>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 118, color: GOLD, marginBottom: 24 }}>IN IT?</div></Rise>
          <Rise delay={-30}><div style={{ display: "inline-block", background: "rgba(20,20,22,0.88)", border: `3px solid ${GOLD}`, borderRadius: 22, padding: "14px 30px", fontFamily: BODY, fontWeight: 700, fontSize: 44, color: TEXT }}>58 fruits, veggies &amp; <Gold>herbs</Gold></div></Rise>
        </div>
      </PhotoScene>
    </Series.Sequence>

    {/* 2. blueberries */}
    <Series.Sequence durationInFrames={SCENE}>
      <PhotoScene src="scene-blue-field.jpg" pos="50% 45%">
        <div style={{ position: "absolute", left: 70, right: 70, bottom: 200 }}>
          <Rise delay={4}><div style={{ ...headline, fontSize: 112 }}>BLUEBERRIES.</div></Rise>
          <Rise delay={12}><div style={{ ...headline, fontSize: 112, color: GOLD, marginBottom: 24 }}>57 CALORIES.</div></Rise>
          <Pill delay={24}>10 g sugar · <Gold>9.7 mg</Gold> vitamin C</Pill>
          <Rise delay={36}><div style={{ fontFamily: BODY, color: "#cfc9b8", fontSize: 36, marginTop: 20 }}>Per 100 g, Canadian Nutrient File.</div></Rise>
        </div>
      </PhotoScene>
    </Series.Sequence>

    {/* 3. live blueberry card */}
    <Series.Sequence durationInFrames={SCENE + 24}>
      <CardScene src="screen-produce-blueberries.png" bg="scene-blue-field.jpg" aspect={613 / 380} kicker="LIVE ON THE SITE" line1="REAL NUMBERS." line2="HONEST EVIDENCE." note="Memory benefit: promising, not conclusive." />
    </Series.Sequence>

    {/* 4. spinach */}
    <Series.Sequence durationInFrames={SCENE}>
      <PhotoScene src="scene-spinach-colander.jpg" pos="50% 45%">
        <div style={{ position: "absolute", left: 70, right: 70, bottom: 200 }}>
          <Rise delay={4}><div style={{ ...headline, fontSize: 112 }}>SPINACH.</div></Rise>
          <Rise delay={12}><div style={{ ...headline, fontSize: 112, color: GOLD, marginBottom: 24 }}>23 CALORIES.</div></Rise>
          <Pill delay={24}><Gold>483 mcg</Gold> vitamin K · <Gold>194 mcg</Gold> folate</Pill>
          <Rise delay={36}><div style={{ fontFamily: BODY, color: "#cfc9b8", fontSize: 36, marginTop: 20 }}>One catch: high in oxalate. Matters for kidney stones.</div></Rise>
        </div>
      </PhotoScene>
    </Series.Sequence>

    {/* 5. live spinach card */}
    <Series.Sequence durationInFrames={SCENE + 24}>
      <CardScene src="screen-produce-spinach.png" bg="scene-spinach-colander.jpg" aspect={767 / 380} kicker="EVERY ONE LABELLED" line1="THE GOOD." line2="THE CATCH." note="Sources shown on every card." />
    </Series.Sequence>

    {/* 6. close */}
    <Series.Sequence durationInFrames={SCENE}>
      <AbsoluteFill style={{ background: "#0b0b0c", justifyContent: "center", padding: 80 }}>
        <Logo />
        <Rise delay={4}><div style={{ ...headline, fontSize: 96 }}>58 FRUITS,</div></Rise>
        <Rise delay={10}><div style={{ ...headline, fontSize: 96 }}>VEGGIES &amp;</div></Rise>
        <Rise delay={16}><div style={{ ...headline, fontSize: 96, color: GOLD }}>HERBS.</div></Rise>
        <Rise delay={28}>
          <p style={{ fontFamily: BODY, color: "#cfc9b8", fontSize: 42, lineHeight: 1.35, marginTop: 36, maxWidth: 880 }}>
            Real numbers and an honest evidence label on every one. Free, no account.
          </p>
        </Rise>
        <Rise delay={44}>
          <div style={{ marginTop: 40, background: GOLD, color: "#0b0b0c", fontFamily: BODY, fontWeight: 700, fontSize: 44, padding: "26px 40px", borderRadius: 14, display: "inline-block" }}>
            gorillafuel.ca/smoothies/produce
          </div>
        </Rise>
      </AbsoluteFill>
    </Series.Sequence>
  </Series>
);
