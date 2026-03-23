import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { Move } from "./move";
export const Trail: React.FC<{
  amount: number;
  extraOffset?: number;
  children: React.ReactNode;
}> = ({ amount, extraOffset = 0, children }) => {
  return (
    <AbsoluteFill>
      {new Array(amount).fill(true).map((a, i) => {
        return (
          <Sequence key={i} from={i * 3}>
            <AbsoluteFill
              style={{
                translate: `0 ${-extraOffset}px`,
              }}
            >
              <Move delay={0}>
                <AbsoluteFill
                  style={{
                    scale: String(1 - i / amount),
                  }}
                >
                  {children}
                </AbsoluteFill>
              </Move>
            </AbsoluteFill>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
