import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Series } from "remotion";
import { loadFont as loadArchivo } from "@remotion/google-fonts/ArchivoBlack";
import { loadFont as loadBarlow } from "@remotion/google-fonts/Barlow";

const { fontFamily: DISPLAY } = loadArchivo("normal", { weights: ["400"], subsets: ["latin"] });
const { fontFamily: BODY } = loadBarlow("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });

const GOLD = "#e8b23a";
const TEXT = "#f4f2ec";
const SCENE = 90;

const headline: React.CSSProperties = { fontFamily: DISPLAY, color: TEXT, fontSize: 112, lineHeight: 1.0, letterSpacing: -2 };

const Logo: React.FC = () => (
  <div style={{ position: "absolute", top: 70, left: 70, display: "flex", alignItems: "center", gap: 18 }}>
    <Img src={staticFile("gorilla-logo.jpg")} style={{ width: 76, height: 76, borderRadius: 16 }} />
    <span style={{ fontFamily: BODY, fontWeight: 700, letterSpacing: 8, color: GOLD, fontSize: 34 }}>GORILLA FUEL</span>
  </div>
);

const Rise: React.FC<{ delay: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ delay, children, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 16, stiffness: 120, mass: 0.8 } });
  return <div style={{ opacity: Math.max(0, Math.min(1, s)), transform: `translateY(${interpolate(s, [0, 1], [30, 0])}px)`, ...style }}>{children}</div>;
};

const Gold: React.FC<{ children: React.ReactNode }> = ({ children }) => <span style={{ color: GOLD }}>{children}</span>;

/** Photo scene: slow zoom, dark gradient for text. `first` skips the fade-in so frame 0 already shows the text. */
const PhotoScene: React.FC<{ src: string; pos?: string; first?: boolean; children: React.ReactNode }> = ({ src, pos = "50% 40%", first = false, children }) => {
  const frame = useCurrentFrame();
  const fade = first ? interpolate(frame, [SCENE - 8, SCENE], [1, 0], { extrapolateLeft: "clamp" }) : interpolate(frame, [0, 8, SCENE - 8, SCENE], [0, 1, 1, 0]);
  const zoom = interpolate(frame, [0, SCENE], [1.0, 1.1]);
  return (
    <AbsoluteFill style={{ opacity: fade, background: "#0b0b0c" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: pos }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0) 40%, rgba(10,8,5,0.9) 76%, rgba(10,8,5,0.96) 100%)" }} />
      <Logo />
      {children}
    </AbsoluteFill>
  );
};

export const BirthdayReel: React.FC = () => (
  <Series>
    {/* 1. thank you */}
    <Series.Sequence durationInFrames={SCENE}>
      <PhotoScene src="scene-produce-flat.jpg" pos="50% 60%" first>
        <div style={{ position: "absolute", left: 70, right: 70, bottom: 220 }}>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 130 }}>THANK YOU</div></Rise>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 88, color: GOLD }}>FOR THE BIRTHDAY</div></Rise>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 88, color: GOLD }}>WISHES.</div></Rise>
        </div>
      </PhotoScene>
    </Series.Sequence>

    {/* 2. the joke */}
    <Series.Sequence durationInFrames={SCENE}>
      <PhotoScene src="scene-scan.jpg" pos="50% 40%">
        <div style={{ position: "absolute", left: 70, right: 70, bottom: 220 }}>
          <Rise delay={4}><div style={{ ...headline, fontSize: 96 }}>WANT TO GET</div></Rise>
          <Rise delay={10}><div style={{ ...headline, fontSize: 96 }}>ME A GIFT?</div></Rise>
          <Rise delay={24}><div style={{ ...headline, fontSize: 112, color: GOLD, marginTop: 18 }}>SCAN SOMETHING.</div></Rise>
          <Rise delay={38}><div style={{ fontFamily: BODY, color: "#cfc9b8", fontSize: 40, marginTop: 20 }}>It's free. I'll take it.</div></Rise>
        </div>
      </PhotoScene>
    </Series.Sequence>

    {/* 3. the link */}
    <Series.Sequence durationInFrames={120}>
      <AbsoluteFill style={{ background: "#0b0b0c", justifyContent: "center", padding: 80 }}>
        <Logo />
        <Rise delay={4}><div style={{ ...headline, fontSize: 100 }}>CHECK WHAT'S</div></Rise>
        <Rise delay={10}><div style={{ ...headline, fontSize: 100 }}>ACTUALLY IN IT.</div></Rise>
        <Rise delay={22}>
          <p style={{ fontFamily: BODY, color: "#cfc9b8", fontSize: 44, lineHeight: 1.35, marginTop: 32, maxWidth: 880 }}>
            Scan a barcode, or look up the health benefits of what's in your fridge. No account needed.
          </p>
        </Rise>
        <Rise delay={36}>
          <div style={{ marginTop: 50, background: GOLD, color: "#0b0b0c", fontFamily: DISPLAY, fontSize: 100, padding: "44px 0", borderRadius: 24, display: "block", textAlign: "center", width: 920, letterSpacing: -1 }}>
            gorillafuel.ca
          </div>
        </Rise>
      </AbsoluteFill>
    </Series.Sequence>
  </Series>
);
