import EE from "eventemitter3";
import FFManager from "./utils/ffmpegManager";
import CanvasPlayer from "./stage";

export interface AudioConfig {
  id?: number | string;
  startTime: number;
  duration: number;
  src: string;
  volume: number;
  loop: boolean;
  mute?: boolean;
  speed?: number;
}

export default class AudioObject extends EE {
  #audio: HTMLAudioElement;
  #audioData: AudioConfig;
  #player: CanvasPlayer;

  constructor(player: CanvasPlayer, audioData: AudioConfig) {
    super();
    this.#player = player;
    this.#audioData = audioData;
    const audio = document.createElement("audio");
    audio.crossOrigin = "anonymous";
    this.#audio = audio;
    this._init();
    this.#player.on("pause", () => this.handlePlayerPause());
  }

  handlePlayerPause() {
    this.#audio.pause();
  }

  public async _init() {
    const { loop, volume, src } = this.#audioData;
    this.#audio.loop = loop;
    this.#audio.src = src;
    this.#audio.volume = volume;
  }

  _render(time: number, force: boolean = false) {
    const startTime = time - this.#audioData.startTime;
    const { duration, speed } = this.#audioData;

    this.#audio.playbackRate = speed || 1;

    let audioTime = startTime || 0;
    const audioDuration = duration; // 音频实际总长度
    if (force) {
      console.log("force", force);
      this.#audio.currentTime = audioTime;
    }

    if (
      !this.#player.paused &&
      this.#audio.paused &&
      (!audioDuration || audioTime < audioDuration - 0.1)
    ) {
      const promise = this.#audio.play();
      promise &&
        promise.catch(() => {
          /* */
        });
    }
  }

  public destroy() {
    this.#audio.pause();
  }
}
