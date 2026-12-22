import { AbsoluteFill, Series } from "remotion";
import { loadFont as loadBarlow } from "@remotion/google-fonts/Barlow";
import { CardScene, Gold, GOLD, headline, Logo, PhotoScene, Pill, Rise, SCENE } from "./ProduceReel";

const { fontFamily: BODY } = loadBarlow("normal", { weights: ["400", "600", "700"], subsets: ["latin"] });

const BG = "scene-produce-flat.jpg";

export const PICKED_FRAMES = SCENE + (SCENE + 24) * 3 + 120;

export const PickedReel: React.FC = () => (
  <Series>
    {/* 1. hook: text already on screen at frame 0 */}
    <Series.Sequence durationInFrames={SCENE}>
      <PhotoScene src={BG} pos="50% 60%" first>
        <div style={{ position: "absolute", left: 70, right: 70, bottom: 220 }}>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 128 }}>YOU ASKED.</div></Rise>
          <Rise delay={-30}><div style={{ ...headline, fontSize: 128, color: GOLD, marginBottom: 24 }}>WE CHECKED.</div></Rise>
          <Rise delay={-30}>
            <div style={{ display: "inline-block", background: "rgba(20,20,22,0.88)", border: `3px solid ${GOLD}`, borderRadius: 22, padding: "14px 30px", fontFamily: BODY, fontWeight: 700, fontSize: 44, color: "#f4f2ec" }}>
              ginger · pineapple · <Gold>huckleberry</Gold>
            </div>
          </Rise>
        </div>
      </PhotoScene>
    </Series.Sequence>

    {/* 2. ginger */}
    <Series.Sequence durationInFrames={SCENE + 24}>
      <CardScene src="screen-ginger.png" bg={BG} aspect={1806 / 1140} kicker="GINGER" line1="GOOD FOR" line2="NAUSEA." note="Moderate evidence. The rest is preliminary." />
    </Series.Sequence>

    {/* 3. pineapple */}
    <Series.Sequence durationInFrames={SCENE + 24}>
      <CardScene src="screen-pineapple.png" bg={BG} aspect={1383 / 1140} kicker="PINEAPPLE" line1="SWEETER" line2="UPSIDE DOWN?" note="No good evidence. Sugar is set at harvest." />
    </Series.Sequence>

    {/* 4. huckleberry */}
    <Series.Sequence durationInFrames={SCENE + 24}>
      <CardScene src="screen-huckleberry.png" bg={BG} aspect={2412 / 1140} kicker="WILD HUCKLEBERRIES" line1="NO HUMAN" line2="TRIALS YET." note="We say so on the card." />
    </Series.Sequence>

    {/* 5. close: invite the next pick */}
    <Series.Sequence durationInFrames={120}>
      <AbsoluteFill style={{ background: "#0b0b0c", justifyContent: "center", padding: 80 }}>
        <Logo />
        <Rise delay={4}><div style={{ ...headline, fontSize: 96 }}>WHAT SHOULD</div></Rise>
        <Rise delay={10}><div style={{ ...headline, fontSize: 96 }}>WE CHECK</div></Rise>
        <Rise delay={16}><div style={{ ...headline, fontSize: 96, color: GOLD }}>NEXT?</div></Rise>
        <Rise delay={28}>
          <p style={{ fontFamily: BODY, color: "#cfc9b8", fontSize: 44, lineHeight: 1.35, marginTop: 34, maxWidth: 880 }}>
            Drop a fruit, veggie or herb in the comments. I'll look it up and post the card.
          </p>
        </Rise>
        <Rise delay={44}><Pill delay={0}>gorillafuel.ca/smoothies/produce</Pill></Rise>
      </AbsoluteFill>
    </Series.Sequence>
  </Series>
);
