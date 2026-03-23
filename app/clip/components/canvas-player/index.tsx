"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Player from "@/app/clip/player/stage";
import FFmpegManager from "@/app/clip/player/utils/ffmpegManager";
import { CircularProgress, Slider } from "@mui/material";
import PlayCircleIcon from "@mui/icons-material/PlayCircle";
import PauseCircleIcon from "@mui/icons-material/PauseCircle";
import styles from "./index.module.scss";

import { videoData } from "./data";

const CanvasPlayer = () => {
  const _time = useRef<number>(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [player, setPlayer] = useState<Player>();
  const [loading, setLoading] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);

  player?.on("pause", (e) => {
    setPlaying(false);
  });
  player?.on("timeupdate", (time: number) => {
    _time.current = time;
    setCurrentTime(time);
  });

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

  useEffect(() => {
    if (!player || loading) {
      return;
    }
    if (playing) {
      player.play();
    } else {
      console.log(">>>>>>pause");
      player.pause();
    }
  }, [player, playing, loading]);

  useEffect(() => {
    if (!player || loading) {
      return;
    }
    // seek 还是正常播放
    if (_time.current !== currentTime) {
      // player.currentTime = currentTime;
      player.render(currentTime, true);
    } else {
      player.render(currentTime, false);
    }
  }, [currentTime, loading, player]);

  const handleChange = (e: any) => {
    const { value } = e.target;
    if (player) {
      setCurrentTime((Number(value) / 100) * player!.duration);
    }
  };

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
    } else {
      setPlaying(true);
    }
  };

  return (
    <div className={styles["player-container"]}>
      <div className={styles.player}>
        <canvas ref={canvasRef!} />
        {loading && <CircularProgress className={styles.loading} />}
      </div>
      {!loading && (
        <div className={styles.controller}>
          <div className={styles.play} onClick={togglePlay}>
            {playing ? <PauseCircleIcon /> : <PlayCircleIcon />}
          </div>

          <Slider
            value={
              player!.duration ? (currentTime / player!.duration) * 100 : 0
            }
            step={0.001}
            onChange={handleChange}
          />
        </div>
      )}
    </div>
  );
};
export default CanvasPlayer;
