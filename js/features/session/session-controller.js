/** Session controller: owns the typing engine, no DOM access. */

import { TypingEngine } from "../../typing-engine.js";

export class SessionController {
  constructor(config, handlers = {}) {
    this.config = config;
    this.finished = false;
    this.engine = new TypingEngine({
      text: config.text,
      lang: config.kbLang,
      caseSensitive: config.caseSensitive,
      soundEnabled: config.soundEnabled,
      strictMode: config.strictMode,
      minWpm: config.minWpm,
      minAccuracy: config.minAccuracy,
      timeLimitMs: config.timeLimitMs,
      onUpdate: (update) => {
        if (handlers.onUpdate) handlers.onUpdate(update);
      },
      onComplete: (result) => {
        this.finished = true;
        if (handlers.onComplete) handlers.onComplete(result);
      },
    });
  }

  get chars() {
    return this.engine.chars;
  }

  get status() {
    return this.engine.status;
  }

  get nextChar() {
    return this.engine.nextChar;
  }

  start() {
    this.engine.start();
  }

  handleKey(key) {
    return this.engine.handleKey(key);
  }

  getResult() {
    return this.engine.getResult();
  }

  destroy() {
    this.engine.destroy();
  }
}
