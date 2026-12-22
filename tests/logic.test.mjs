import test from "node:test";
import assert from "node:assert/strict";
import { computeMetrics, starsFor } from "../js/scoring.js";
import { normalizeTypingText } from "../js/normalize-text.js";
import { TypingEngine } from "../js/typing-engine.js";
import {
  PHYSICAL_ROWS,
  charToCode,
  needsShift,
  fingersForChar,
} from "../js/data/keyboard-layouts.js";
import { FA_LESSONS } from "../data/lessons/fa.js";
import { EN_LESSONS } from "../data/lessons/en.js";
import { HAND_FINGERS, handFingerRects } from "../js/ui/keyboard.js";

test("normalizeTypingText keeps ZWNJ and cleans other artifacts", () => {
  const zwnj = "\u200c";
  assert.equal(normalizeTypingText(`می${zwnj}روم`), `می${zwnj}روم`);
  assert.equal(normalizeTypingText("a\u200db"), "ab");
  assert.equal(normalizeTypingText("مي\u00a0ك"), "می ک");
  assert.equal(normalizeTypingText("  hello   world  "), "hello world");
});

test("computeMetrics rounds WPM/CPM and accuracy", () => {
  const m = computeMetrics({
    correctChars: 100,
    totalTyped: 120,
    incorrectChars: 20,
    durationMs: 60000,
  });
  assert.equal(m.wpm, 20);
  assert.equal(m.cpm, 100);
  assert.equal(m.accuracy, 83.3);
  assert.equal(m.totalErrors, 20);
});

test("starsFor gives free practice realistic thresholds", () => {
  assert.equal(starsFor({ wpm: 0, accuracy: 100, minWpm: 0, minAccuracy: 0 }), 0);
  assert.equal(starsFor({ wpm: 19, accuracy: 100, minWpm: 0, minAccuracy: 0 }), 0);
  assert.equal(starsFor({ wpm: 20, accuracy: 89.9, minWpm: 0, minAccuracy: 0 }), 0);
  assert.equal(starsFor({ wpm: 20, accuracy: 90, minWpm: 0, minAccuracy: 0 }), 1);
  assert.equal(starsFor({ wpm: 22, accuracy: 93, minWpm: 0, minAccuracy: 0 }), 2);
  assert.equal(starsFor({ wpm: 25, accuracy: 96, minWpm: 0, minAccuracy: 0 }), 3);
});

test("starsFor caps bonus thresholds at 99%", () => {
  assert.equal(starsFor({ wpm: 40, accuracy: 99, minWpm: 20, minAccuracy: 95 }), 3);
  assert.equal(starsFor({ wpm: 25, accuracy: 99, minWpm: 20, minAccuracy: 93 }), 3);
});

test("TypingEngine auto-skips ZWNJ without a key press", () => {
  let completed = null;
  const updates = [];
  const engine = new TypingEngine({
    text: "می\u200cروم",
    lang: "fa",
    soundEnabled: false,
    onUpdate: (u) => updates.push(u),
    onComplete: (r) => {
      completed = r;
    },
  });
  for (const ch of ["م", "ی", "ر", "و", "م"]) {
    const out = engine.handleKey(ch);
    assert.equal(out.ok, true);
  }
  engine.destroy();
  assert.ok(completed, "session should complete");
  assert.equal(completed.correctChars, 5);
  assert.equal(completed.accuracy, 100);
  assert.equal(completed.progress, 100);
  assert.equal(completed.maxCombo, 5);
  // After typing "ی", the engine exposes "ر" (never the invisible ZWNJ).
  const afterYeh = updates.find((u) => u.index === 3);
  assert.ok(afterYeh);
  assert.equal(afterYeh.nextChar, "ر");
});

test("TypingEngine Backspace steps over auto-skipped invisibles", () => {
  const engine = new TypingEngine({
    text: "ا\u200cب",
    lang: "fa",
    soundEnabled: false,
  });
  engine.handleKey("ا");
  assert.equal(engine.index, 2);
  assert.equal(engine.nextChar, "ب");
  engine.handleKey("Backspace");
  assert.equal(engine.index, 0);
  assert.equal(engine.nextChar, "ا");
  assert.equal(engine.status[1], "pending");
  engine.destroy();
});

test("TypingEngine combo increments/resets and tracks maxCombo", () => {
  const engine = new TypingEngine({
    text: "ab",
    lang: "en",
    strictMode: true,
    soundEnabled: false,
  });
  engine.handleKey("a");
  assert.equal(engine.combo, 1);
  engine.handleKey("x");
  assert.equal(engine.combo, 0);
  assert.equal(engine.maxCombo, 1);
  engine.handleKey("b");
  assert.equal(engine.combo, 1);
  assert.equal(engine.maxCombo, 1);
  engine.destroy();

  const engine2 = new TypingEngine({
    text: "abc",
    lang: "en",
    soundEnabled: false,
  });
  engine2.handleKey("a");
  engine2.handleKey("Backspace");
  assert.equal(engine2.combo, 0);
  engine2.handleKey("a");
  engine2.handleKey("b");
  engine2.handleKey("c");
  assert.equal(engine2.maxCombo, 3);
  engine2.destroy();
});

test("Persian keyboard layout follows ISIRI 9147 symbols and hamza keys", () => {
  assert.equal(charToCode("«", "fa"), "KeyL");
  assert.equal(charToCode("»", "fa"), "KeyK");
  assert.equal(charToCode("؛", "fa"), "Quote");
  assert.equal(charToCode(":", "fa"), "Semicolon");
  assert.equal(charToCode("ُ", "fa"), "KeyT");
  assert.equal(charToCode("آ", "fa"), "KeyH");
  assert.equal(charToCode("ً", "fa"), "KeyR");
  assert.equal(charToCode("ؤ", "fa"), "KeyA");
  assert.equal(charToCode("ئ", "fa"), "KeyS");
  assert.equal(charToCode("إ", "fa"), "KeyF");
  assert.equal(charToCode("أ", "fa"), "KeyG");
  assert.equal(charToCode("ة", "fa"), "KeyJ");
  assert.equal(charToCode("ء", "fa"), "KeyM");
  assert.equal(charToCode("ك", "fa"), "KeyZ");
  assert.equal(charToCode("ٔ", "fa"), "KeyN");
  assert.equal(charToCode("ٰ", "fa"), "KeyV");
  assert.equal(charToCode("ٓ", "fa"), "KeyX");
  assert.equal(charToCode("[", "fa"), "KeyP");
  assert.equal(charToCode("]", "fa"), "KeyO");
  assert.equal(charToCode("{", "fa"), "BracketRight");
  assert.equal(charToCode("}", "fa"), "BracketLeft");
  assert.equal(charToCode("ـ", "fa"), "Minus");
  assert.equal(needsShift("«", "fa"), true);
  assert.equal(needsShift("آ", "fa"), true);
  assert.equal(needsShift("ـ", "fa"), true);

  const byCode = Object.fromEntries(PHYSICAL_ROWS.flat().map((key) => [key.code, key]));
  assert.equal(byCode.KeyK.labels.fa[1], "»");
  assert.equal(byCode.KeyL.labels.fa[1], "«");
  assert.equal(byCode.Semicolon.labels.fa[1], ":");
  assert.equal(byCode.Quote.labels.fa[1], "؛");
  assert.equal(byCode.Backquote.labels.fa[1], "÷");
});

test("hand diagrams mirror correctly with thumbs toward the centre", () => {
  const left = handFingerRects("left");
  const right = handFingerRects("right");
  assert.deepEqual(left.map((r) => r.finger), HAND_FINGERS.left);
  assert.deepEqual(right.map((r) => r.finger), HAND_FINGERS.right);

  const L = Object.fromEntries(left.map((r) => [r.finger, r]));
  const R = Object.fromEntries(right.map((r) => [r.finger, r]));

  const leftOrder = ["l-pinky", "l-ring", "l-middle", "l-index", "l-thumb"];
  const rightOrder = ["r-thumb", "r-index", "r-middle", "r-ring", "r-pinky"];
  for (let i = 0; i < leftOrder.length - 1; i++) {
    assert.ok(L[leftOrder[i]].x < L[leftOrder[i + 1]].x, "left fingers must run pinky→thumb");
    assert.ok(R[rightOrder[i]].x < R[rightOrder[i + 1]].x, "right fingers must run thumb→pinky");
  }

  const pairs = [
    ["l-pinky", "r-pinky"],
    ["l-ring", "r-ring"],
    ["l-middle", "r-middle"],
    ["l-index", "r-index"],
    ["l-thumb", "r-thumb"],
  ];
  for (const [l, r] of pairs) {
    // The two hands are mirror images across the middle of a 130-unit hand box.
    assert.equal(L[l].x + L[l].width + R[r].x, 130);
  }
});

test("keyboard labels map to their keys and infer Shift for fa/en", () => {
  assert.equal(charToCode(":", "en"), "Semicolon");
  assert.equal(needsShift(":", "en"), true);
  assert.deepEqual(fingersForChar(":", "en"), ["r-pinky", "l-pinky"]);
  assert.deepEqual(fingersForChar("آ", "fa"), ["r-index", "l-pinky"]);
  assert.deepEqual(fingersForChar("٪", "fa"), ["l-index", "r-pinky"]);
  assert.deepEqual(fingersForChar("a", "en"), ["l-pinky"]);
  assert.deepEqual(fingersForChar(" ", "en"), ["r-thumb"]);

  const invisible = /[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/;
  for (const lang of ["fa", "en"]) {
    for (const row of PHYSICAL_ROWS) {
      for (const key of row) {
        const [primary, shifted] = key.labels[lang];
        for (const [index, label] of [primary, shifted].entries()) {
          if (!label || invisible.test(label)) continue;
          assert.equal(charToCode(label, lang), key.code, `${lang} label ${label} should map to ${key.code}`);
          assert.equal(needsShift(label, lang), index === 1, `${lang} Shift flag for ${label}`);
        }
      }
    }
  }
});

test("all visible characters in lessons have a physical key mapping", () => {
  const invisible = /[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/;
  for (const [lang, lessons] of [["fa", FA_LESSONS], ["en", EN_LESSONS]]) {
    const missing = new Set();
    for (const lesson of lessons) {
      const text = [lesson.chars || "", ...(lesson.words || []), ...(lesson.sentences || [])].join("");
      for (const char of text) {
        if (char === "\n" || char === "\r" || char === " " || invisible.test(char)) continue;
        if (!charToCode(char, lang)) missing.add(char);
      }
    }
    assert.deepEqual([...missing], [], `${lang} lessons contain unmapped characters`);
  }
});
