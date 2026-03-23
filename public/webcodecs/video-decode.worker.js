// import Canvas2DRenderer from "./canvas2dRender";
importScripts("canvas2dRender.js", "demuxer_mp4.worker.js");

// Status UI. Messages are batched per animation frame.
let pendingStatus = null;

function setStatus(type, message) {
  if (pendingStatus) {
    pendingStatus[type] = message;
  } else {
    pendingStatus = { [type]: message };
    self.requestAnimationFrame(statusAnimationFrame);
  }
}

function statusAnimationFrame() {
  self.postMessage(pendingStatus);
  pendingStatus = null;
}

let render = null;
let pendingFrame = null;
let startTime = null;
let frameCount = 0;

function renderFrame(frame) {
  if (!pendingFrame) {
    // Schedule rendering in the next animation frame.
    requestAnimationFrame(renderAnimationFrame);
  } else {
    // Close the current pending frame before replacing it.
    pendingFrame.close();
  }
  // Set or replace the pending frame.
  pendingFrame = frame;
}

function renderAnimationFrame() {
  renderer.draw(pendingFrame);
  pendingFrame = null;
}

function handleFrame(frame) {
  // console.log("videoFrame", frame);
  // Update statistics.
  if (startTime == null) {
    startTime = performance.now();
  } else {
    const elapsed = (performance.now() - startTime) / 1000;
    const fps = ++frameCount / elapsed;
    setStatus("render", `${fps.toFixed(0)} fps`);
  }

  // Schedule the frame to be rendered.
  renderFrame(frame);
}

function handleError(err) {
  setStatus("decode", err);
}

function start({ dataUri, canvas }) {
  renderer = new Canvas2DRenderer(canvas);

  // Set up a VideoDecoer.
  const decoder = new VideoDecoder({
    // callback,参数为VideoFrame
    output: handleFrame,
    error: handleError,
  });

  /** fetch and demux the media data */
  new MP4Demuxer(dataUri, {
    onConfig(config) {
      setStatus(
        "decode",
        `${config.codec} @ ${config.codedWidth}x${config.codedHeight}`
      );
      // 设置解码器参数
      decoder.configure(config);
    },
    onChunk(chunk) {
      decoder.decode(chunk);
    },
    setStatus,
  });
}

self.addEventListener("message", (message) => start(message.data), {
  once: true,
});
