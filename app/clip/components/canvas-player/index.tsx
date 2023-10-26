"use client";
import React, { useEffect, useRef, useState } from "react";
import Player from "@/app/clip/player/stage";
import FFmpegManager from "@/app/clip/player/utils/ffmpegManager";
import { CircularProgress } from "@mui/material";
import styles from "./index.module.scss";

import { videoData } from "./data";

const CanvasPlayer = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [player, setPlayer] = useState<Player>();
  const [loading, setLoading] = useState<boolean>(true);
  useEffect(() => {
    const ffmpeg = new FFmpegManager();
    const _player = new Player({
      stage: canvasRef.current as HTMLCanvasElement,
      ffmpeg,
      stageSize: {
        width: 800,
        height: 450,
      },
    });
    _player.data = videoData;
    ffmpeg.init();
    setPlayer(_player);
    // @ts-ignore
    window.player = _player;
  }, []);
  useEffect(() => {
    if (player) {
      player.loadingChangedCallback = (loading) => {
        setLoading(loading);
      };
    }
  }, [player]);

  return (
    <div className={styles.player}>
      <canvas ref={canvasRef!} />
      {loading && <CircularProgress className={styles.loading} />}
    </div>
  );
};
export default CanvasPlayer;
