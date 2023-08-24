import React from "react";
import { AbsoluteFill } from "remotion";
import styles from "./index.module.scss";
export const Background: React.FC = () => {
  const handleClick = () => {
    console.log("点击了背景");
  };
  return <AbsoluteFill onClick={handleClick} style={{ background: "#000" }} />;
};
