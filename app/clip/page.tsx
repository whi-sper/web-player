import React from "react";
import { CanvasPlayer, TrackContainer } from "./components/index";

import styles from "./index.module.scss";

const Page = () => {
  return (
    <div className={styles.clip}>
      <CanvasPlayer />

      {/* <TrackContainer /> */}
    </div>
  );
};
export default Page;
