import EE from "eventemitter3";
import Manager from "./manager";
import { isVideo, writeFileVideo } from "./utils/index";
import type FFManager from "./utils/ffmpegManager";
import Ticker from "./ticker";
import AudioObject from "./audio";

type DataType = "video" | "audio" | "text" | "image" | "effect" | "filter";
export interface PlayerOption {
  id: string;
  name: string;
  type: DataType;
  src: string;
  main?: boolean;
  width: number;
  height: number;
  startTime: number;
  duration: number;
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

  #ticker: Ticker | null = null;
  #lastDate = 0;
  // 默认30
  #fps = 30;

  #currentTime: number = 0;
  #paused: boolean = true;

  #manager: Manager = new Manager();
  #audios: AudioObject[] = [];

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
    this.#initWatch();
    this.#initTicker();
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
    // @TODO 初始化时销毁所有的object，这里暂时只有音频
    this.#audios.forEach((a) => a.destroy());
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
      switch (d.type) {
        case "video":
          await writeFileVideo(d, this.#ffmpeg);
          const { start, end, audioUrl } = await this.#ffmpeg.getAudio(
            [
              {
                ...d,
                start: d.startTime,
                end: d.startTime + d.duration,
              } as any,
            ],
            []
          );
          this.#audios.push(
            new AudioObject(this, {
              startTime: start,
              duration: end - start,
              src: audioUrl,
              volume: 0.5,
              loop: false,
            })
          );
      }
    }
  }

  async #drawCanvas(force: boolean = false) {
    const videoList: Array<any> = [];
    const audioList: Array<any> = [];
    const imageList: Array<any> = [];
    this.#data.forEach((d) => {
      switch (d.type) {
        case "video":
          videoList.push(() => this.#drawToRenderCanvas(d));
        case "image":
          imageList.push(() => this.#drawToRenderCanvas(d));
      }
    });

    this.#audios.forEach((a) => {
      audioList.push(() => this.#audioPlay(a, force));
    });

    this.clearCanvas();
    await videoList.reduce(
      (chain, nextPromise) => chain.then(() => nextPromise()),
      Promise.resolve()
    ); // 顺序绘制，保证视频在底部
    await imageList.reduce(
      (chain, nextPromise) => chain.then(() => nextPromise()),
      Promise.resolve()
    );
    await audioList.reduce(
      (chain, nextPromise) => chain.then(() => nextPromise()),
      Promise.resolve()
    );
    await this.#drawToPlayerCanvas();
  }

  #drawToRenderCanvas(playerItem: PlayerOption) {
    return new Promise((resolve) => {
      const { sourceWidth, sourceHeight, drawW, drawH, diffW, diffH } =
        this.#computedRect(playerItem, this.#stageSize);
      // TODO 当前帧在预览范围内再
      const { type, name } = playerItem;
      if (isVideo(type)) {
        const frameIndex = Math.round(
          this.time2Frame(this.#currentTime, playerItem)
        );
        const frame = Math.max(frameIndex, 1); // 默认展示首帧
        const blobFrame = this.#ffmpeg.getFrame(name, frame);
        createImageBitmap(blobFrame as Blob).then((imageBitmap) => {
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
          resolve(true);
        });
      } else {
        const tempImage = new Image();
        tempImage.src = playerItem.src;
        tempImage.crossOrigin = "Anonymous";
        tempImage.onload = () => {
          this.#renderContext?.drawImage(
            tempImage,
            0,
            0,
            sourceWidth,
            sourceHeight,
            0,
            0,
            drawW / 3,
            drawH / 3
          );
          resolve(true);
        };
      }
    });
  }

  #audioPlay(audio: AudioObject, force: boolean = false) {
    return new Promise((resolve) => {
      audio._render(this.#currentTime, force);
      resolve(true);
    });
  }
  /**
   * 初始化 Ticker
   */
  #initTicker() {
    this.#ticker = new Ticker(
      (date) => {
        this.#_tick((date - this.#lastDate) / 1000 + this.#currentTime);
        this.#lastDate = date;
      },
      {
        FPS: this.#fps,
      }
    );
  }

  #_tick(time: number) {
    time = Math.min(time, this.duration);
    this.#currentTime = time;

    this.emit("timeupdate", time);

    // 到最后一秒 则暂停
    if (time === this.duration) {
      this.#paused = true;
      this.#_pauseTicker();

      this.emit("pause");
    }
  }

  #_pauseTicker() {
    this.#ticker?.stop();
  }

  #_resumeTicker() {
    this.#lastDate = Date.now();
    this.#ticker?.start();
  }

  public play() {
    if (!this.#paused) return;

    // 如果在结尾处1帧执行,则跳到开头
    if (this.currentTime + 0.05 >= this.duration) {
      this.currentTime = 0;
    }

    this.#paused = false;
    this.#_resumeTicker();
  }

  public pause() {
    if (this.#paused) return;

    this.#paused = true;
    this.#_pauseTicker();

    this.emit("pause");
  }

  public get paused() {
    return this.#paused;
  }

  /**
   * 获取当前时间
   */
  public get currentTime() {
    return this.#currentTime;
  }

  /**
   * 设置当前时间
   * @param time
   */
  public set currentTime(time: number) {
    this.#currentTime = time;
    this.#lastDate = Date.now();
    console.log("currentTime>>>", time);
    this.#drawCanvas(true);
    this.emit("timeupdate", time);
  }

  public render(time: number, force: boolean) {
    this.#currentTime = time;
    this.#lastDate = Date.now();
    this.#drawCanvas(force);
    this.emit("timeupdate", time);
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
    if (type === "image") {
      defaultW = width;
      defaultH = width;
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

  get duration() {
    const lastObject = this.#data.reduce(
      (max, current) =>
        current.startTime + current.duration > max.startTime + max.duration
          ? current
          : max,
      this.#data[0]
    );

    return lastObject.duration + lastObject.startTime;
  }

  time2Frame(currentTime: number, playerItem: PlayerOption) {
    // 假设fps为30

    const { startTime, duration } = playerItem;
    return ((currentTime - startTime) / duration) * duration * this.#fps;
  }

  /**
   * 元素销毁
   */
  public destroy() {
    this.data.forEach((d) => {
      // d?.destroy();
    });
  }
}
