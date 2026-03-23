import React from "react";
import { AbsoluteFill } from "remotion";
export const YellowHeart: React.FC<{ emoji: string }> = ({ emoji }) => {
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      {emoji}
    </AbsoluteFill>
  );
};
