import { AbsoluteFill, Img, Series, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadArchivo } from "@remotion/google-fonts/ArchivoBlack";
import { loadFont as loadBarlow } from "@remotion/google-fonts/Barlow";
import { GOLD, Gold, Logo, Rise, headline } from "./ProduceReel";

const { fontFamily: DISPLAY } = loadArchivo("normal", { weights: ["400"], subsets: ["latin"] });
const { fontFamily: BODY } = loadBarlow("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });
void DISPLAY;

const TEXT = "#f4f2ec";
const MUTED = "#cfc9b8";

// Scene lengths (frames @30fps). Music is never baked in: add your own when posting.
const S = { hook: 105, plan: 100, workout: 110, journal: 100, fuel: 90, close: 115 };
export const FITNESS_FRAMES = S.hook + S.plan + S.workout + S.journal + S.fuel + S.close;

/** Fades a scene in and out. The first scene skips the fade-in so frame 0 already has its hook on screen. */
const Scene: React.FC<{ len: number; first?: boolean; children: React.ReactNode }> = ({ len, first, children }) => {
  const frame = useCurrentFrame();
  const opacity = first
    ? interpolate(frame, [len - 8, len], [1, 0], { extrapolateLeft: "clamp" })
    : interpolate(frame, [0, 8, len - 8, len], [0, 1, 1, 0]);
  return (
    <AbsoluteFill style={{ opacity, background: "#0b0b0c" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 78%, rgba(232,178,58,0.20) 0%, rgba(11,11,12,0) 62%)" }} />
      {children}
    </AbsoluteFill>
  );
};

/** A phone showing a live screen capture, rising in from below with a slow push-in. */
const Phone: React.FC<{ src: string; len: number; delay?: number }> = ({ src, len, delay = 6 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 18, stiffness: 90, mass: 0.9 } });
  const W = 540;
  const H = Math.round(W * (2532 / 1170));
  const push = interpolate(frame, [0, len], [1, 1.035]);
  return (
    <div
      style={{
        position: "absolute",
        left: (1080 - W) / 2,
        top: 590,
        width: W,
        height: H,
        borderRadius: 64,
        overflow: "hidden",
        border: "10px solid #1c1c1f",
        boxShadow: "0 50px 110px rgba(0,0,0,0.75), 0 0 0 2px #34343a",
        background: "#0b0b0c",
        opacity: Math.min(1, s * 1.4),
        transform: `translateY(${interpolate(s, [0, 1], [140, 0])}px) scale(${push})`,
        transformOrigin: "50% 40%",
      }}
    >
      <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 0%", display: "block" }} />
    </div>
  );
};

const Kicker: React.FC<{ delay?: number; children: React.ReactNode }> = ({ delay = 0, children }) => (
  <Rise delay={delay}>
    <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 38, letterSpacing: 7, color: GOLD, marginBottom: 12 }}>{children}</div>
  </Rise>
);

const Chip: React.FC<{ delay: number; children: React.ReactNode }> = ({ delay, children }) => (
  <Rise delay={delay} style={{ display: "inline-block" }}>
    <div style={{ background: "rgba(20,20,22,0.9)", border: `3px solid ${GOLD}`, borderRadius: 22, padding: "12px 26px", fontFamily: BODY, fontWeight: 700, fontSize: 46, color: TEXT }}>
      {children}
    </div>
  </Rise>
);

const Head: React.FC<{ a: string; b: string; size?: number; delay?: number }> = ({ a, b, size = 96, delay = 4 }) => (
  <>
    <Rise delay={delay}><div style={{ ...headline, fontSize: size }}>{a}</div></Rise>
    <Rise delay={delay + 7}><div style={{ ...headline, fontSize: size, color: GOLD }}>{b}</div></Rise>
  </>
);

export const FitnessReel: React.FC = () => (
  <Series>
    {/* 1. hook: text is on screen at frame 0 */}
    <Series.Sequence durationInFrames={S.hook}>
      <Scene len={S.hook} first>
        <Logo />
        <div style={{ position: "absolute", left: 70, right: 70, top: 190 }}>
          <Rise delay={-30}><div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 38, letterSpacing: 7, color: GOLD, marginBottom: 12 }}>NEW YEAR&apos;S RESOLUTION?</div></Rise>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 90 }}>START YOUR</div></Rise>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 90, color: GOLD }}>JAN 1 WORKOUT</div></Rise>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 90 }}>TODAY.</div></Rise>
        </div>
        <Phone src="fit-today.png" len={S.hook} delay={-4} />
      </Scene>
    </Series.Sequence>

    {/* 2. plans + week */}
    <Series.Sequence durationInFrames={S.plan}>
      <Scene len={S.plan}>
        <Logo />
        <div style={{ position: "absolute", left: 70, right: 70, top: 190 }}>
          <Kicker>PICK A GOAL</Kicker>
          <Head a="5 PLANS." b="YOUR WEEK, SET." size={92} />
          <Rise delay={24}>
            <div style={{ fontFamily: BODY, color: MUTED, fontSize: 36, marginTop: 14 }}>Lean Down · Build · Tone Up · Stay Healthy · Energize</div>
          </Rise>
        </div>
        <Phone src="fit-week.png" len={S.plan} />
      </Scene>
    </Series.Sequence>

    {/* 3. guided workout */}
    <Series.Sequence durationInFrames={S.workout}>
      <Scene len={S.workout}>
        <Logo />
        <div style={{ position: "absolute", left: 70, right: 70, top: 190 }}>
          <Kicker>WORKOUT MODE</Kicker>
          <Head a="ONE MOVE" b="AT A TIME." size={96} />
          <Rise delay={24}>
            <div style={{ fontFamily: BODY, color: MUTED, fontSize: 36, marginTop: 14 }}>Timer, rest, set counter. Your own music keeps playing.</div>
          </Rise>
        </div>
        <Phone src="fit-player.png" len={S.workout} />
      </Scene>
    </Series.Sequence>

    {/* 4. journal (sample data, labelled) */}
    <Series.Sequence durationInFrames={S.journal}>
      <Scene len={S.journal}>
        <Logo />
        <div style={{ position: "absolute", left: 70, right: 70, top: 190 }}>
          <Kicker>THE JOURNAL</Kicker>
          <Head a="LOG EVERY SET." b="WATCH IT CLIMB." size={88} />
          <Rise delay={24}>
            <div style={{ fontFamily: BODY, color: MUTED, fontSize: 36, marginTop: 14 }}>Stays on your phone. Example data shown.</div>
          </Rise>
        </div>
        <Phone src="fit-journal.png" len={S.journal} />
      </Scene>
    </Series.Sequence>

    {/* 5. fuel it */}
    <Series.Sequence durationInFrames={S.fuel}>
      <Scene len={S.fuel}>
        <Logo />
        <div style={{ position: "absolute", left: 70, right: 70, top: 560 }}>
          <Kicker>AND THE FOOD SIDE</Kicker>
          <Head a="THEN" b="FUEL IT." size={170} />
          <div style={{ display: "flex", flexDirection: "column", gap: 24, marginTop: 56, alignItems: "flex-start" }}>
            <Chip delay={22}>Meals from <Gold>your fridge</Gold></Chip>
            <Chip delay={30}>A weekly <Gold>budget</Gold> meal plan</Chip>
            <Chip delay={38}>Scan products <Gold>as you shop</Gold></Chip>
          </div>
          <Rise delay={50}><div style={{ fontFamily: BODY, color: MUTED, fontSize: 42, marginTop: 44 }}>Every meal gets an honest score.</div></Rise>
        </div>
      </Scene>
    </Series.Sequence>

    {/* 6. close */}
    <Series.Sequence durationInFrames={S.close}>
      <Scene len={S.close}>
        <Logo />
        <div style={{ position: "absolute", left: 70, right: 70, top: 480 }}>
          <Rise delay={2}><div style={{ ...headline, fontSize: 118 }}>FREE.</div></Rise>
          <Rise delay={9}><div style={{ ...headline, fontSize: 118 }}>NO SIGN-UP.</div></Rise>
          <Rise delay={16}><div style={{ ...headline, fontSize: 118, color: GOLD }}>START TODAY.</div></Rise>
          <Rise delay={30}>
            <p style={{ fontFamily: BODY, color: MUTED, fontSize: 42, lineHeight: 1.35, marginTop: 36, maxWidth: 880 }}>
              Your January 1 workout can start right now. Everything stays on your device.
            </p>
          </Rise>
          <Rise delay={46}>
            <div style={{ marginTop: 44, background: GOLD, color: "#0b0b0c", fontFamily: BODY, fontWeight: 700, fontSize: 48, padding: "26px 40px", borderRadius: 14, display: "inline-block" }}>
              gorillafuel.ca/fitness
            </div>
          </Rise>
        </div>
      </Scene>
    </Series.Sequence>
  </Series>
);
