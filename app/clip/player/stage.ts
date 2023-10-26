import EE from "eventemitter3";
import Manager from "./manager";
import { isVideo, writeFileVideo } from "./utils/index";
import type FFManager from "./utils/ffmpegManager";

type DataType = "video" | "audio" | "text" | "image" | "effect" | "filter";
export interface PlayerOption {
  id: string;
  name: string;
  type: DataType;
  src: string;
  main?: boolean;
  width: number;
  height: number;
}

export default class CanvasPlayer extends EE {
  /** 舞台 */
  stage: HTMLCanvasElement;
  stageContext: CanvasRenderingContext2D | null = null;
  /** 预渲染播放器 */
  #renderPlayer: HTMLCanvasElement = document.createElement("canvas");
  #renderContext: CanvasRenderingContext2D | null = null;
  #data: PlayerOption[] = [];
  #ffmpeg: FFManager;
  #stageSize: {
    width: number;
    height: number;
  };

  #manager: Manager = new Manager();

  loading: boolean = true;
  loadingChangedCallback: ((loading: boolean) => void) | null = null;

  constructor(options: {
    stage: HTMLCanvasElement;
    ffmpeg: FFManager;
    stageSize: { width: number; height: number };
  }) {
    super();
    this.stage = options.stage;
    this.#ffmpeg = options.ffmpeg;
    this.#stageSize = options.stageSize;
    console.log("this.#stageSize", this.#stageSize);

    this.#initWatch();
  }

  #initWatch() {
    this.stageContext = this.stage!.getContext("2d");
    this.#renderContext = this.#renderPlayer.getContext("2d");
    this.stage.width = this.#stageSize.width;
    this.stage.height = this.#stageSize.height;
    this.#renderPlayer.width = this.#stageSize.width;
    this.#renderPlayer.height = this.#stageSize.height;
    this.#initPlayer();
  }

  async #initPlayer() {
    this.loading = true;
    this.#ffmpeg.on("ffmpeg-loaded", async () => {
      await this.sourceHandler();
      this.#drawCanvas();
      this.loading = false;
      // Notify the callback that the loading state has changed
      if (this.loadingChangedCallback) {
        this.loadingChangedCallback(this.loading);
      }
    });
  }

  async sourceHandler() {
    for (const d of this.#data) {
      console.log("d", d);
      switch (d.type) {
        case "video":
          await writeFileVideo(d, this.#ffmpeg);
      }
    }
  }

  async #drawCanvas() {
    const videoList: Array<any> = [];
    this.#data.forEach((d) => {
      switch (d.type) {
        case "video":
          videoList.push(() => this.#drawToRenderCanvas(d));
      }
    });

    this.clearCanvas();
    await videoList.reduce(
      (chain, nextPromise) => chain.then(() => nextPromise()),
      Promise.resolve()
    ); // 顺序绘制，保证视频在底部
    await this.#drawToPlayerCanvas();
  }

  #drawToRenderCanvas(playerItem: PlayerOption) {
    return new Promise((resolve) => {
      const {
        sourceWidth,
        sourceHeight,
        drawL,
        drawT,
        drawW,
        drawH,
        diffW,
        diffH,
      } = this.#computedRect(playerItem, this.#stageSize);
      // TODO 当前帧在预览范围内再
      const { type, name } = playerItem;
      if (isVideo(type)) {
        const frame = 1; // 默认展示首帧
        const blobFrame = this.#ffmpeg.getFrame(name, frame);
        const blobFrame2 = this.#ffmpeg.getFrame(name, 100);
        const blobFrame3 = this.#ffmpeg.getFrame(name, 200);
        const blobFrame4 = this.#ffmpeg.getFrame(name, 300);
        console.log("blobframe", blobFrame2, blobFrame3, blobFrame4);
        createImageBitmap(blobFrame4 as Blob).then((imageBitmap) => {
          this.#renderContext?.drawImage(
            imageBitmap,
            0,
            0,
            sourceWidth,
            sourceHeight,
            diffW / 2,
            diffH / 2,
            drawW,
            drawH
          );
          console.log(
            sourceWidth,
            sourceHeight,
            diffW / 2,
            diffH / 2,
            drawW,
            drawH
          );
          resolve(true);
        });
      }
    });
  }

  async #drawToPlayerCanvas() {
    return new Promise((resolve) => {
      this.stageContext?.drawImage(
        this.#renderPlayer,
        0,
        0,
        this.#renderPlayer.width,
        this.#renderPlayer.height,
        0,
        0,
        this.#stageSize.width,
        this.#stageSize.height
      );
      resolve(true);
    });
  }

  #computedRect(
    taskItem: PlayerOption,
    canvasSize: { width: number; height: number }
  ) {
    // @ TODO 一些位置信息 ，缩放 偏移量等
    const { width, height, type } = taskItem;
    const { width: playerW, height: playerH } = canvasSize;
    let defaultW = playerW;
    let defaultH = playerH;
    if (type === "video") {
      const proportionalW = Math.floor((playerH / height) * width); // 等高宽度
      const proportionalH = Math.floor((playerW / width) * height); // 等宽高度
      // 默认渲染位置
      if (proportionalW > playerW) {
        // 等高场景下宽度溢出，则采用等宽， 高度上下留白
        defaultH = proportionalH;
      } else if (proportionalH > playerH) {
        // 等宽场景下高度溢出，则采用等高， 宽度左右留白
        defaultW = proportionalW;
      }
    }

    // 由默认位置计算偏移缩放位置
    const scaleW = Math.floor((defaultW * 100) / 100);
    const scaleH = Math.floor((defaultH * 100) / 100);
    const scaleL = Math.floor((defaultW - scaleW) / 2);
    const scaleT = Math.floor((defaultH - scaleH) / 2);
    const diffW = Math.floor(playerW - scaleW);
    const diffH = Math.floor(playerH - scaleH);
    return {
      drawL: scaleL,
      drawT: scaleT,
      drawW: scaleW,
      drawH: scaleH,
      sourceWidth: width,
      sourceHeight: height,
      defaultW,
      defaultH,
      diffW,
      diffH,
    };
  }

  clearCanvas() {
    if (this.#renderContext) {
      this.#renderContext.fillStyle = "#111827";
      this.#renderContext.fillRect(
        0,
        0,
        this.#renderPlayer.width,
        this.#renderPlayer.height
      );
    }
  }

  set data(data: PlayerOption[]) {
    this.#data = data;
  }
}
