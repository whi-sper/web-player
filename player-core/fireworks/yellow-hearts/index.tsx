import React from "react";
import { AbsoluteFill } from "remotion";
import { Explosion } from "../explosion";
import { Move } from "../move";
import { Shrinking } from "../shrinking";
import { YellowHeart } from "./yellow-heart";
export const YellowHearts: React.FC<{ emoji: string }> = ({ emoji }) => {
  return (
    <AbsoluteFill
      style={{
        rotate: "0.3rad",
      }}
    >
      <Explosion>
        <Move delay={20}>
          <AbsoluteFill
            style={{
              transform: `translateY(-50px)`,
            }}
          >
            <Shrinking>
              <YellowHeart emoji={emoji} />
            </Shrinking>
          </AbsoluteFill>
        </Move>
      </Explosion>
    </AbsoluteFill>
  );
};
