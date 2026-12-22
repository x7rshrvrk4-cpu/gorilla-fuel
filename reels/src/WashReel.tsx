import { AbsoluteFill, Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame, Series } from "remotion";
import { loadFont as loadBarlow } from "@remotion/google-fonts/Barlow";
import { GOLD, Gold, Logo, Pill, Rise, headline } from "./ProduceReel";

const { fontFamily: BODY } = loadBarlow("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });

// Each source clip is 3 s at 30 fps = 90 frames.
const CLIP = 90;
const END = 120;
export const WASH_FRAMES = CLIP * 3 + END;

const note: React.CSSProperties = { fontFamily: BODY, color: "#cfc9b8", fontSize: 36, marginTop: 20 };

const ClipScene: React.FC<{ src: string; first?: boolean; children: React.ReactNode }> = ({ src, first = false, children }) => {
  const frame = useCurrentFrame();
  const fade = first
    ? interpolate(frame, [CLIP - 8, CLIP], [1, 0], { extrapolateLeft: "clamp" })
    : interpolate(frame, [0, 8, CLIP - 8, CLIP], [0, 1, 1, 0]);
  return (
    <AbsoluteFill style={{ opacity: fade, background: "#0b0b0c" }}>
      <OffthreadVideo src={staticFile(src)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0) 40%, rgba(10,8,5,0.9) 76%, rgba(10,8,5,0.96) 100%)" }} />
      <Logo />
      {children}
    </AbsoluteFill>
  );
};

export const WashReel: React.FC = () => (
  <Series>
    {/* 1. hook: text on screen at frame 0 */}
    <Series.Sequence durationInFrames={CLIP}>
      <ClipScene src="wash-rinse.mp4" first>
        <div style={{ position: "absolute", left: 70, right: 70, bottom: 200 }}>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 104 }}>DOES WASHING</div></Rise>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 104 }}>REMOVE</div></Rise>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 104, color: GOLD, marginBottom: 24 }}>PESTICIDES?</div></Rise>
          <Rise delay={-30}><div style={{ ...note, marginTop: 0 }}>Partly. Here is what the data says.</div></Rise>
        </div>
      </ClipScene>
    </Series.Sequence>

    {/* 2. the lab result, labelled as one study */}
    <Series.Sequence durationInFrames={CLIP}>
      <ClipScene src="wash-bowl.mp4">
        <div style={{ position: "absolute", left: 70, right: 70, bottom: 200 }}>
          <Rise delay={4}><div style={{ ...headline, fontSize: 150, color: GOLD }}>~96%</div></Rise>
          <Rise delay={12}><div style={{ ...headline, fontSize: 64, marginBottom: 24 }}>of surface phosmet removed by a baking soda soak</div></Rise>
          <Pill delay={24}>Thiabendazole: <Gold>~80%</Gold></Pill>
          <Rise delay={36}><div style={note}>One lab study on apples, 2017. Two pesticides.</div></Rise>
        </div>
      </ClipScene>
    </Series.Sequence>

    {/* 3. what Canada actually finds */}
    <Series.Sequence durationInFrames={CLIP}>
      <ClipScene src="wash-aisle.mp4">
        <div style={{ position: "absolute", left: 70, right: 70, bottom: 200 }}>
          <Rise delay={4}><div style={{ ...headline, fontSize: 150, color: GOLD }}>97.7%</div></Rise>
          <Rise delay={12}><div style={{ ...headline, fontSize: 64, marginBottom: 24 }}>of Canadian samples met the legal limit</div></Rise>
          <Rise delay={36}><div style={note}>CFIA, 2021-22, about 14,500 samples.</div></Rise>
        </div>
      </ClipScene>
    </Series.Sequence>

    {/* 4. the caveat and the link */}
    <Series.Sequence durationInFrames={END}>
      <AbsoluteFill style={{ background: "#0b0b0c" }}>
        <Logo />
        <div style={{ position: "absolute", left: 70, right: 70, top: 560 }}>
          <Rise delay={4}><div style={{ ...headline, fontSize: 96 }}>SOME OF IT</div></Rise>
          <Rise delay={10}><div style={{ ...headline, fontSize: 96, color: GOLD, marginBottom: 36 }}>GETS INSIDE.</div></Rise>
          <Rise delay={20}><div style={{ fontFamily: BODY, fontWeight: 600, color: "#f4f2ec", fontSize: 46, lineHeight: 1.3 }}>
            In that study, 4.4% of the applied phosmet and about 20% of the thiabendazole penetrated the apple.
          </div></Rise>
          <Rise delay={34}><div style={{ ...note, fontSize: 38 }}>Glyphosate: IARC and EFSA differ. We show both sides.</div></Rise>
        </div>
        <div style={{ position: "absolute", left: 70, right: 70, bottom: 190 }}>
          <Rise delay={50}><div style={{ fontFamily: BODY, fontWeight: 700, color: GOLD, fontSize: 48 }}>gorillafuel.ca/smoothies/produce</div></Rise>
          <Rise delay={54}><div style={{ ...note, fontSize: 30, marginTop: 8 }}>Not medical advice. Sources on the page.</div></Rise>
        </div>
      </AbsoluteFill>
    </Series.Sequence>
  </Series>
);
