"use client";
import React, { useEffect, useRef } from "react";

const foods = [
  "🍇",
  "🍈",
  "🍉",
  "🍊",
  "🍋",
  "🍌",
  "🍍",
  "🥭",
  "🍎",
  "🍏",
  "🍐",
  "🍑",
  "🍒",
  "🍓",
  "🥝",
  "🍅",
  "🥥",
  "🥑",
  "🍆",
  "🥔",
  "🥕",
  "🌽",
  "🌶️",
  "🥒",
  "🥬",
  "🥦",
  "🧄",
  "🧅",
  "🍄",
  "🥜",
  "🌰",
  "🍞",
  "🍞",
  "🥐",
  "🥖",
  "🥨",
  "🥯",
  "🥞",
  "🧇",
  "🧀",
  "🍖",
  "🍗",
  "🥩",
  "🥓",
  "🍔",
  "🍟",
  "🍕",
  "🌭",
  "🥪",
  "🌮",
  "🌯",
  "🥙",
  "🧆",
  "🥚",
  "🍳",
  "🥘",
  "🍲",
  "🥣",
  "🥗",
  "🍿",
  "🧈",
  "🧂",
  "🥫",
  "🍱",
  "🍘",
  "🍙",
  "🍚",
  "🍛",
  "🍜",
  "🍝",
  "🍠",
  "🍢",
  "🍣",
  "🍤",
  "🍥",
  "🥮",
  "🍡",
  "🥟",
  "🥠",
  "🥡",
  "🦀",
  "🦞",
  "🦐",
  "🦑",
  "🦪",
  "🍦",
  "🍧",
  "🍨",
  "🍩",
  "🍪",
  "🎂",
  "🍰",
  "🧁",
  "🥧",
  "🍫",
  "🍬",
  "🍭",
  "🍮",
  "🍯",
  "🍼",
  "🥛",
  "☕",
  "🍵",
  "🍶",
  "🍾",
  "🍷",
  "🍸",
  "🍹",
  "🍺",
  "🍻",
  "🥂",
  "🥃",
  "🥤",
  "🧃",
  "🧉",
  "🧊",
];

function getRandomFood() {
  let index = Math.floor(Math.random() * foods.length);
  return foods[index];
}

function DrawingAnimation() {
  const srcCanvasRef = useRef(null);
  const dstRef = useRef(null);

  useEffect(() => {
    const srcCanvas = srcCanvasRef.current! as HTMLCanvasElement;
    const dstContainer = dstRef.current! as HTMLElement;

    const startDrawing = async () => {
      const ctx = srcCanvas.getContext("2d")!;
      ctx.fillStyle = "#fff5e6";
      let width = srcCanvas.width;
      let height = srcCanvas.height;
      let cx = width / 2;
      let cy = height / 2;
      let r = Math.min(width, height) / 5;

      ctx.font = "30px Helvetica";
      const text =
        getRandomFood() + "📹📷Hello WebCodecs 🎥🎞️" + getRandomFood();
      const size = ctx.measureText(text).width;

      let drawOneFrame = function (time: number) {
        let angle = Math.PI * 2 * (time / 5000);
        let scale = 1 + 0.3 * Math.sin(Math.PI * 2 * (time / 7000));
        ctx.save();
        ctx.fillRect(0, 0, width, height);

        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.scale(scale, scale);

        ctx.fillStyle = "hsl(" + angle * 40 + ",80%,50%)";
        ctx.fillRect(-size / 2, 10, size, 25);

        ctx.fillStyle = "black";
        ctx.fillText(text, -size / 2, 0);

        ctx.restore();
        window.requestAnimationFrame(drawOneFrame);
      };
      window.requestAnimationFrame(drawOneFrame);
    };

    const startWorker = () => {
      let worker = new Worker("video-worker.js", { name: "Video worker" });
      worker.onmessage = function (e) {
        // Recreate worker in case of an error
        console.log("Worker error: " + e.data);
        worker.terminate();
        startWorker();
      };

      // Capture animation track for the source canvas
      const fps = 25;
      // 返回一个实时捕捉的画布
      let stream = srcCanvas.captureStream(fps);
      // 该流中视频轨道的 MediaStreamTrack 对象序列 的第一个元素
      const track = stream.getVideoTracks()[0];
      // @ts-ignore
      const media_processor = new MediaStreamTrackProcessor(track);
      const reader = media_processor.readable;
      console.log("track", reader);

      // Create a new destination canvas
      const dst_cnv = document.createElement("canvas");
      dst_cnv.width = srcCanvas.width;
      dst_cnv.height = srcCanvas.height;

      if (dstContainer.firstChild)
        dstContainer.removeChild(dstContainer.firstChild);
      dstContainer.appendChild(dst_cnv);

      // 将控制转移到一个在主线程或者 web worker 的 OffscreenCanvas 对象上。
      let offscreen = dst_cnv.transferControlToOffscreen();
      worker.postMessage(
        {
          canvas: offscreen,
          frame_source: reader,
          fps: fps,
        },
        [offscreen, reader]
      );
    };

    if (!("VideoFrame" in window)) {
      dstContainer.innerHTML = "<h1>WebCodecs API is not supported.</h1>";
      return;
    }

    startDrawing();
    startWorker();
  }, []);

  return (
    <div>
      <canvas ref={srcCanvasRef} width={640} height={480}></canvas>
      <div ref={dstRef} style={{ display: "inline", marginLeft: 10 }}></div>
    </div>
  );
}

export default DrawingAnimation;
