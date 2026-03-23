"use client";
import { ChangeEvent, useCallback, useRef, useState } from "react";
import { Player, PlayerRef } from "@remotion/player";
import MyVideo from "@/player-core/fireworks";
import PlayCircleIcon from "@mui/icons-material/PlayCircle";
import PauseCircleIcon from "@mui/icons-material/PauseCircle";
import RadioGroup from "@mui/material/RadioGroup";
import styles from "./index.module.scss";
import { FormControlLabel, FormLabel, Radio } from "@mui/material";

const App: React.FC = () => {
  const playerRef = useRef<PlayerRef>(null);
  const [emoji, setEmoji] = useState("💛");
  const [play, setPlay] = useState<boolean>(false);

  const seekToMiddle = useCallback(() => {
    const { current } = playerRef;
    if (!current) {
      return;
    }
    current.seekTo(60);
  }, []);

  const handleChange = (
    event: ChangeEvent<HTMLInputElement>,
    value: string
  ) => {
    setEmoji(value);
  };

  const handleTogglePlay = () => {
    setPlay(!play)
    playerRef.current?.toggle();
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.up}>
        <div className={styles.left}>
          <Player
            // controls
            ref={playerRef}
            component={MyVideo}
            style={{ width: "100%", height: "100%" }}
            durationInFrames={120}
            compositionWidth={1920}
            compositionHeight={1080}
            fps={30}
            inputProps={{
              emoji,
            }}
          />
        </div>
        <div className={styles.right}>
          <FormLabel id="demo-controlled-radio-buttons-group">Emoji</FormLabel>
          <RadioGroup
            aria-labelledby="demo-controlled-radio-buttons-group"
            name="controlled-radio-buttons-group"
            value={emoji}
            onChange={handleChange}
          >
            <FormControlLabel value="💙" control={<Radio />} label="💙" />
            <FormControlLabel value="💛" control={<Radio />} label="💛" />
          </RadioGroup>
        </div>
      </div>
      <div className={styles.down} onClick={handleTogglePlay}>
        {play ? <PauseCircleIcon /> : <PlayCircleIcon />}
      </div>
    </div>
  );
};
export default App;
