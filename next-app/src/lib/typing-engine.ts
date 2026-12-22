import { computeMetrics, passedStage, starsFor } from "./scoring";
import { playKeyCorrect, playKeyWrong, playStageComplete } from "./audio";
import type { KeyStats, Lang, SessionResult } from "./types";

export type CharStatus = "pending" | "correct" | "incorrect";

export interface EngineUpdate {
  index: number;
  status: CharStatus[];
  chars: string[];
  remainingMs: number;
  progress: number;
  result: SessionResult;
  finished: boolean;
  nextChar: string | null;
  combo: number;
  rejected?: boolean;
  expected?: string;
}

export interface EngineOptions {
  text: string;
  lang: Lang;
  caseSensitive?: boolean;
  soundEnabled?: boolean;
  strictMode?: boolean;
  minWpm?: number;
  minAccuracy?: number;
  timeLimitMs?: number;
  onUpdate?: (update: EngineUpdate) => void;
  onComplete?: (result: SessionResult) => void;
}

export class TypingEngine {
  readonly chars: string[];
  readonly lang: Lang;

  status: CharStatus[];
  index = 0;
  correctChars = 0;
  totalTyped = 0;
  incorrectChars = 0;
  correctedErrors = 0;
  rejectedKeys = 0;
  keyStats: KeyStats = {};
  startedAt: number | null = null;
  endedAt: number | null = null;
  finished = false;
  destroyed = false;
  combo = 0;
  maxCombo = 0;

  private readonly caseSensitive: boolean;
  private readonly soundEnabled: boolean;
  private readonly strictMode: boolean;
  private readonly minWpm: number;
  private readonly minAccuracy: number;
  private readonly timeLimitMs: number;
  private readonly onUpdate: (update: EngineUpdate) => void;
  private readonly onComplete: (result: SessionResult) => void;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(options: EngineOptions) {
    this.chars = Array.from(options.text || "");
    this.lang = options.lang;
    this.caseSensitive = options.caseSensitive !== false;
    this.soundEnabled = options.soundEnabled !== false;
    this.strictMode = options.strictMode === true;
    this.minWpm = options.minWpm || 0;
    this.minAccuracy = options.minAccuracy || 0;
    this.timeLimitMs = options.timeLimitMs || 0;
    this.onUpdate = options.onUpdate || (() => undefined);
    this.onComplete = options.onComplete || (() => undefined);
    this.status = this.chars.map(() => "pending");
  }

  get progressRatio(): number {
    if (!this.chars.length) return 0;
    return this.index / this.chars.length;
  }

  get remainingMs(): number {
    if (!this.timeLimitMs || !this.startedAt) return this.timeLimitMs || 0;
    return Math.max(0, this.timeLimitMs - (performance.now() - this.startedAt));
  }

  get elapsedMs(): number {
    if (this.startedAt == null) return 0;
    const end = this.endedAt ?? performance.now();
    return Math.max(0, end - this.startedAt);
  }

  get nextChar(): string | null {
    return this.chars[this.index] || null;
  }

  snapshot(): SessionResult {
    return this.buildResult(false);
  }

  start() {
    if (this.startedAt != null) return;
    this.startedAt = performance.now();
    this.timer = setInterval(() => {
      if (this.finished || this.destroyed) return;
      if (
        this.timeLimitMs > 0 &&
        this.startedAt &&
        performance.now() - this.startedAt >= this.timeLimitMs
      ) {
        this.finish(true);
        return;
      }
      this.emit();
    }, 250);
    this.emit();
  }

  abort() {
    this.stopTimer();
    if (!this.finished) {
      this.finished = true;
      this.endedAt = performance.now();
      this.emit();
    }
  }

  destroy() {
    this.destroyed = true;
    this.stopTimer();
  }

  handleKey(key: string): {
    handled: boolean;
    ok?: boolean;
    completed?: boolean;
    backspace?: boolean;
    aborted?: boolean;
    done?: boolean;
    rejected?: boolean;
  } {
    if (this.finished) return { handled: false };

    if (this.startedAt == null) this.start();

    if (key === "Escape") {
      this.abort();
      return { handled: true, aborted: true };
    }

    if (key === "Backspace") {
      if (this.index <= 0) return { handled: true };
      // Step back over auto-skipped invisible characters as well.
      let target = this.index - 1;
      while (target > 0) {
        const ch = this.chars[target];
        if (this.normalize(ch) !== "" || ch === " ") break;
        target -= 1;
      }
      for (let i = target + 1; i < this.index; i += 1) {
        this.status[i] = "pending";
      }
      this.index = target;
      if (this.status[this.index] === "correct") {
        this.correctChars = Math.max(0, this.correctChars - 1);
        this.correctedErrors += 1;
      } else if (this.status[this.index] === "incorrect") {
        this.incorrectChars = Math.max(0, this.incorrectChars - 1);
      }
      this.totalTyped = Math.max(0, this.totalTyped - 1);
      this.status[this.index] = "pending";
      this.combo = 0;
      this.emit();
      return { handled: true, backspace: true };
    }

    if (key === "Enter") return this.typeChar("\n");
    if (key == null || key.length !== 1) return { handled: false };
    return this.typeChar(key);
  }

  private typeChar(key: string) {
    if (this.finished) return { handled: false };
    if (this.startedAt == null) this.start();
    if (this.index >= this.chars.length) return { handled: true, done: true };

    this.skipInvisible();

    if (this.index >= this.chars.length) {
      this.finish();
      return { handled: true, ok: true, completed: true };
    }

    const expected = this.normalize(this.chars[this.index]);
    const actual = this.normalize(key);
    const ok = expected === actual;

    if (this.strictMode && !ok) {
      this.rejectedKeys += 1;
      this.incorrectChars += 1;
      this.combo = 0;
      this.bumpKey(expected, false);
      if (this.soundEnabled) playKeyWrong();
      this.emit({ rejected: true, expected: this.chars[this.index] });
      return { handled: true, ok: false, rejected: true };
    }

    this.totalTyped += 1;
    if (ok) {
      this.status[this.index] = "correct";
      this.correctChars += 1;
      this.combo += 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.bumpKey(expected, true);
      if (this.soundEnabled) playKeyCorrect();
    } else {
      this.status[this.index] = "incorrect";
      this.incorrectChars += 1;
      this.combo = 0;
      this.bumpKey(expected, false);
      if (this.soundEnabled) playKeyWrong();
    }

    this.index += 1;
    this.skipInvisible();

    if (this.index >= this.chars.length) {
      this.finish();
      return { handled: true, ok, completed: true };
    }

    this.emit();
    return { handled: true, ok };
  }

  private skipInvisible() {
    while (this.index < this.chars.length) {
      const peek = this.normalize(this.chars[this.index]);
      if (peek === "" && this.chars[this.index] !== " ") {
        this.status[this.index] = "correct";
        this.index += 1;
        continue;
      }
      break;
    }
  }

  private normalize(char: string | null): string {
    if (char == null) return "";
    let out = char;
    if (!this.caseSensitive && this.lang === "en") out = out.toLowerCase();

    const code = out.codePointAt(0) ?? 0;
    if (
      code === 0x200b ||
      code === 0x200c ||
      code === 0x200d ||
      code === 0x200e ||
      code === 0x200f ||
      code === 0xfeff ||
      code === 0x0640
    ) {
      return "";
    }

    if (
      code === 0x00a0 ||
      code === 0x1680 ||
      (code >= 0x2000 && code <= 0x200a) ||
      code === 0x202f ||
      code === 0x205f ||
      code === 0x3000 ||
      out === "\t"
    ) {
      return " ";
    }

    return out.replace(/ـ/g, "").replace(/ي/g, "ی").replace(/ى/g, "ی").replace(/ك/g, "ک");
  }

  private bumpKey(char: string, ok: boolean) {
    if (!char || char === " ") return;
    const stat = this.keyStats[char] || (this.keyStats[char] = { hits: 0, misses: 0 });
    if (ok) stat.hits += 1;
    else stat.misses += 1;
  }

  private buildResult(timedOut = false): SessionResult {
    const attempts = this.totalTyped + this.rejectedKeys;
    const metrics = computeMetrics({
      correctChars: this.correctChars,
      totalTyped: Math.max(attempts, this.totalTyped),
      incorrectChars: this.incorrectChars,
      durationMs: this.elapsedMs,
      correctedErrors: this.correctedErrors,
    });

    const stars = starsFor({
      wpm: metrics.wpm,
      accuracy: metrics.accuracy,
      minWpm: this.minWpm,
      minAccuracy: this.minAccuracy,
    });

    const completed = this.progressRatio >= 0.999;
    let passed: boolean;

    if (this.timeLimitMs > 0) {
      const minProgress = this.strictMode ? 0.4 : 0.25;
      const minAccuracy = Math.max(this.minAccuracy, 85);
      passed =
        this.progressRatio >= minProgress &&
        metrics.accuracy >= minAccuracy &&
        metrics.wpm >= this.minWpm &&
        this.correctChars > 0;
    } else {
      passed =
        completed &&
        passedStage({
          wpm: metrics.wpm,
          accuracy: metrics.accuracy,
          minWpm: this.minWpm,
          minAccuracy: this.minAccuracy,
        });
    }

    const errorChars = Object.entries(this.keyStats)
      .filter(([, value]) => value.misses > 0)
      .sort((a, b) => b[1].misses - a[1].misses)
      .slice(0, 8)
      .map(([ch, value]) => ({
        ch,
        misses: value.misses,
        hits: value.hits,
      }));

    return {
      ...metrics,
      stars: passed ? stars : 0,
      passed,
      timedOut,
      completed,
      progress: Math.round(this.progressRatio * 1000) / 10,
      lang: this.lang,
      textLength: this.chars.length,
      rejectedKeys: this.rejectedKeys,
      keyStats: this.keyStats,
      errorChars,
      maxCombo: this.maxCombo,
    };
  }

  private finish(timedOut = false) {
    if (this.finished) return;
    this.stopTimer();
    this.finished = true;
    this.endedAt = performance.now();
    const result = this.buildResult(timedOut);
    if (this.soundEnabled && result.passed) playStageComplete();
    this.emit();
    this.onComplete(result);
  }

  private emit(extra: Partial<EngineUpdate> = {}) {
    if (this.destroyed) return;
    this.onUpdate({
      index: this.index,
      status: [...this.status],
      chars: this.chars,
      remainingMs: this.remainingMs,
      progress: this.progressRatio,
      result: this.buildResult(false),
      finished: this.finished,
      nextChar: this.nextChar,
      combo: this.combo,
      ...extra,
    });
  }

  private stopTimer() {
    if (this.timer != null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
