interface TickerConfig {
  FPS?: number;
}

export default class Ticker {
  private _rafId?: number;
  private _rafAddId?: number;

  private _lastDate = 0;

  private _lastAddDate = 0;

  private elapsedMS = 0;

  private _time = 0;

  constructor(
    private callback: (date: number, delta: number) => void,
    private config?: TickerConfig
  ) {}

  private _update = () => {
    const now = Date.now();
    const delta = now - this._lastDate;
    const FPS = (this.config && this.config.FPS) || 60;

    this._rafId = requestAnimationFrame(this._update);
    if (delta > 1000 / FPS) {
      this.callback(now, now - this._lastDate);
      this._lastDate = now;
    }
  };

  start() {
    this._lastDate = Date.now();
    this._update();
  }

  stop() {
    cancelAnimationFrame(this._rafId!);
  }

  private _addUpdate = (fn: any, duration: number) => {
    const now = Date.now();
    this.elapsedMS = now - this._lastAddDate;
    const FPS = (this.config && this.config.FPS) || 60;
    fn();
    this._time += this.elapsedMS / 1000;
    const _fn = () => {
      this._addUpdate(fn, duration);
      if (this.elapsedMS > 1000 / FPS) {
        this.callback(now, now - this._lastAddDate);
        this._lastAddDate = now;
      }
    };
    if (this._time > duration + 0.04) return;
    this._rafAddId = requestAnimationFrame(_fn);
  };

  add(fn: any, duration: number) {
    this._lastAddDate = Date.now();
    this._time = 0;
    this._addUpdate(fn, duration);
  }

  remove(fn?: any) {
    cancelAnimationFrame(this._rafAddId!);
  }
}
