import { AbsoluteFill } from "remotion";
import { Slowed } from "./slowTrail";
import { Dots } from "./dots";
import { RedHearts } from "./red-hearts";
import { YellowHearts } from "./yellow-hearts";
import { Stars } from "./stars";
import { MyAnimation } from "./logo";
import { Background } from "./background";

export default function Fireworks({ emoji }: { emoji: string }) {
  return (
    <AbsoluteFill>
      <Background />
      <Slowed>
        <Dots />
        <RedHearts />
        <YellowHearts emoji={emoji} />
        <Stars />
      </Slowed>
      <MyAnimation />
    </AbsoluteFill>
  );
}
