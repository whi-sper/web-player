"use client";
import React, { useEffect, useRef } from "react";
import Player from "@/app/clip/player/stage";
import FFmpegManager from "@/app/clip/player/utils/ffmpegManager";
import styles from "./index.module.scss";

import { videoData } from "./data";

const CanvasPlayer = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ffmpeg = new FFmpegManager();
    const player = new Player({
      stage: canvasRef.current as HTMLCanvasElement,
      ffmpeg,
    });

    player.data = videoData;
    ffmpeg.init();
    console.log(ffmpeg);
  }, []);
  return (
    <div className={styles.player}>
      <canvas ref={canvasRef!} />
    </div>
  );
};
export default CanvasPlayer;
