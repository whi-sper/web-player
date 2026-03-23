"use client";
import React, {
  useState,
  useRef,
  useCallback,
  useMemo,
  useEffect,
} from "react";
import { Button, FormControlLabel, Radio, RadioGroup } from "@mui/material";
import styles from "./index.module.scss";

const Page = () => {
  const canvasRef = useRef<any>(null);
  const [videoCodec, setVideoCodec] = useState<string>("avc");
  const [fetchStatus, setFetchStatus] = useState<any>("not started");
  const [demuxStatus, setDemuxStatus] = useState<any>("not started");
  const [decodeStatus, setDecodeStatus] = useState<any>("not started");
  const [renderStatus, setRenderStatus] = useState<any>("not started");

  const updateStatus = useCallback((pendingStatus: any) => {
    for (const key in pendingStatus.data) {
      switch (key) {
        case "fetch":
          setFetchStatus(pendingStatus.data["fetch"]);
          break;
        case "demux":
          setDemuxStatus(pendingStatus.data["demux"]);
          break;
        case "decode":
          setDecodeStatus(pendingStatus.data["decode"]);
          break;
        case "render":
          setRenderStatus(pendingStatus.data["render"]);
          break;
      }
    }
  }, []);

  const handleDecode = () => {
    const dataUri = `/video/bbb_video_${videoCodec}_frag.mp4`;
    const srcCanvas = canvasRef.current! as HTMLCanvasElement;
    const canvas = srcCanvas.transferControlToOffscreen();
    const worker = new Worker("/webcodecs/video-decode.worker.js");
    worker.addEventListener("message", updateStatus);
    worker.postMessage({ dataUri, canvas }, [canvas]);
  };

  const handleEncode = () => {
    const srcCanvas = canvasRef.current! as HTMLCanvasElement;
    const canvas = srcCanvas.transferControlToOffscreen();
    const worker = new Worker("/webcodecs/video-encode.worker.js");

    // worker.postMessage(
    //   {
    //     canvas: offscreen,
    //     frame_source: reader,
    //     fps: fps,
    //   },
    //   [offscreen, reader]
    // );
  };

  return (
    <>
      <p>
        This demo decodes all frames from an MP4 file and renders them to a
        canvas as fast as possible. It uses mp4box.js for demuxing.
      </p>
      <RadioGroup
        row
        className={styles.radioGroup}
        value={videoCodec}
        onChange={(e) => setVideoCodec(e.target.value)}
      >
        <label>Video Codec:</label>
        <FormControlLabel value="avc" control={<Radio />} label="H.264" />
        <FormControlLabel value="hevc" control={<Radio />} label="H.265" />
      </RadioGroup>
      <p>
        <Button variant="outlined" onClick={handleDecode}>
          Decode
        </Button>
        <Button variant="outlined" onClick={handleEncode}>
          Encode
        </Button>
      </p>

      <section className={styles.section}>
        <p>
          <span>Fetch: </span>
          {fetchStatus}
        </p>
        <p>
          <span>Demux: </span>
          {demuxStatus}
        </p>
        <p>
          <span>Decode: </span>
          {decodeStatus}
        </p>
        <p>
          <span>Render: </span>
          {renderStatus}
        </p>
      </section>

      <canvas ref={canvasRef} />
    </>
  );
};
export default Page;
