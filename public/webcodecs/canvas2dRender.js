class Canvas2DRenderer {
  #canvas = null;
  #ctx = null;

  constructor(canvas) {
    this.#canvas = canvas;
    this.#ctx = canvas.getContext("2d");
  }

  draw(frame) {
    this.#canvas.width = frame.displayWidth / 2;
    this.#canvas.height = frame.displayHeight / 2;
    this.#ctx.drawImage(frame, 0, 0, this.#canvas.width, this.#canvas.height);
    frame.close();
  }
}
