import { Composition, Series } from "remotion";
import { GorillaReel } from "./GorillaReel";
import { BeautyCompare } from "./BeautyCompare";
import { StillReel } from "./StillReel";
import { DessertReel } from "./DessertReel";
import { PlannerReel } from "./PlannerReel";
import { SmoothieReel } from "./SmoothieReel";
import { WineReel } from "./WineReel";
import { WinePourReel } from "./WinePourReel";
import { ProduceReel } from "./ProduceReel";
import { WashReel, WASH_FRAMES } from "./WashReel";
import { HaloReel, HALO_FRAMES } from "./HaloReel";
import { HolidayReel, HOLIDAY_FRAMES } from "./HolidayReel";
import { HolidayBoardReel, HOLIDAY_BOARD_FRAMES } from "./HolidayBoardReel";
import { HolidayWineReel, HolidayFoodReel, HOLIDAY_SCORED_FRAMES } from "./HolidayScoredReel";
import { BirthdayReel } from "./BirthdayReel";
import { PickedReel, PICKED_FRAMES } from "./PickedReel";
import { FitnessReel, FITNESS_FRAMES } from "./FitnessReel";
import { reelSchema } from "./schema";
import { pickReel, CATALOG_BY_ID } from "./catalog";

const FPS = 30;
const DURATION_SECONDS = 9;
const FRAMES = FPS * DURATION_SECONDS;

const sunscreenProps = CATALOG_BY_ID["sunscreen-scored"].props;

// The combined post video: the SPF intro reel, then the Clean-vs-Flagged
// breakdown, back-to-back as one clip.
const BeautyCombo: React.FC = () => (
  <Series>
    <Series.Sequence durationInFrames={FRAMES}>
      <GorillaReel {...sunscreenProps} />
    </Series.Sequence>
    <Series.Sequence durationInFrames={FRAMES}>
      <BeautyCompare />
    </Series.Sequence>
  </Series>
);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="GorillaReel"
        component={GorillaReel}
        durationInFrames={FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
        schema={reelSchema}
        defaultProps={pickReel().props}
      />
      <Composition
        id="BeautyCompare"
        component={BeautyCompare}
        durationInFrames={FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="StillReel"
        component={StillReel}
        durationInFrames={360}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="DessertReel"
        component={DessertReel}
        durationInFrames={360}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="PlannerReel"
        component={PlannerReel}
        durationInFrames={360}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="SmoothieReel"
        component={SmoothieReel}
        durationInFrames={360}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="WineReel"
        component={WineReel}
        durationInFrames={360}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="ProduceReel"
        component={ProduceReel}
        durationInFrames={96 * 4 + 120 * 2}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="WashReel"
        component={WashReel}
        durationInFrames={WASH_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="HaloReel"
        component={HaloReel}
        durationInFrames={HALO_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="HolidayReel"
        component={HolidayReel}
        durationInFrames={HOLIDAY_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="HolidayBoardReel"
        component={HolidayBoardReel}
        durationInFrames={HOLIDAY_BOARD_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="HolidayWineReel"
        component={HolidayWineReel}
        durationInFrames={HOLIDAY_SCORED_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="HolidayFoodReel"
        component={HolidayFoodReel}
        durationInFrames={HOLIDAY_SCORED_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="BirthdayReel"
        component={BirthdayReel}
        durationInFrames={90 * 2 + 120}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="PickedReel"
        component={PickedReel}
        durationInFrames={PICKED_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="FitnessReel"
        component={FitnessReel}
        durationInFrames={FITNESS_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="WinePourReel"
        component={WinePourReel}
        durationInFrames={450}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="BeautyCombo"
        component={BeautyCombo}
        durationInFrames={FRAMES * 2}
        fps={FPS}
        width={1080}
        height={1920}
      />
    </>
  );
};
