/** Typing session view — renders DOM and forwards input to the controller. */

import { getLessons } from "../state.js";
import { navigate } from "../router.js";
import { formatDuration } from "../scoring.js";
import { titleForLevel } from "../xp.js";
import { renderKeyboard, updateNextKey, handHintHtml, renderHands, updateHands } from "./keyboard.js";
import { burstConfetti } from "../confetti.js";
import { ACHIEVEMENTS, achievementLabel, achievementDesc } from "../achievements.js";
import { resolveSessionConfig } from "../features/session/session-config.js";
import { SessionController } from "../features/session/session-controller.js";
import { persistSessionResult } from "../features/session/session-persistence.js";
import { renderNotFound } from "./states.js";

let controller = null;
let keyHandler = null;

export function destroySession() {
  if (controller) {
    controller.destroy();
    controller = null;
  }
  if (keyHandler) {
    document.removeEventListener("keydown", keyHandler);
    keyHandler = null;
  }
}

/**
 * params:
 *  lesson:       [lang, index]
 *  practice-run: [lang, level, source, length, durationSec, sessionMode?]
 */
export function renderSession(root, routeName, params) {
  destroySession();

  const config = resolveSessionConfig(routeName, params);
  if (!config) {
    if (routeName === "lesson") renderNotFound(root, { kind: "lesson" });
    else navigate("practice");
    return;
  }

  const {
    lang, L, title, desc, lessonIndex, mode, timeLimitMs, sessionMode,
    kbLang, contentDir, isZen, isBoss, showKb, showHands, showLive, showFingerIcon,
  } = config;
  const isLesson = mode === "lesson";

  root.innerHTML = `
    <div class="page page-session fade-in ${isZen ? "is-zen" : ""} ${isBoss ? "is-boss" : ""}"
         data-lang="${kbLang}" dir="${contentDir}">
      <header class="session-header">
        <div class="session-title-block">
          <button type="button" class="btn btn-ghost btn-icon" data-exit title="${L("exit")} (Esc)">✕</button>
          <div>
            <h1 class="session-title">${title}</h1>
            ${desc ? `<p class="session-desc">${desc}</p>` : ""}
          </div>
        </div>
        ${showLive ? `
        <div class="session-live" id="session-live">
          <div class="live-stat"><span class="live-label">${L("wpm")}</span><span class="live-value" data-m="wpm">0</span></div>
          <div class="live-stat"><span class="live-label">${L("accuracy")}</span><span class="live-value" data-m="acc">100%</span></div>
          <div class="live-stat"><span class="live-label">${L("time")}</span><span class="live-value" data-m="time">0:00</span></div>
          <div class="live-stat"><span class="live-label">${L("errors")}</span><span class="live-value" data-m="err">0</span></div>
          <div class="live-stat combo-stat"><span class="live-label">${L("combo")}</span><span class="live-value" data-m="combo">0</span></div>
        </div>` : ""}
      </header>

      ${isBoss ? `<div class="boss-bar"><i id="boss-fill" style="width:100%"></i><span id="boss-time"></span></div>` : ""}

      <div class="session-progress"><i id="session-bar" style="width:0%"></i></div>

      <div class="typing-area" id="typing-area" tabindex="0" role="textbox" aria-label="${L("startTyping")}">
        <div class="char-stream" id="char-stream" dir="${contentDir}"></div>
        <div class="typing-hint" id="typing-hint">${L("startTyping")}</div>
        <div class="combo-pop" id="combo-pop" hidden></div>
        <input id="mobile-input" class="mobile-typing-input" type="text"
               autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"
               enterkeyhint="done" aria-hidden="true" tabindex="-1" />
      </div>

      ${showHands ? `<div class="hand-hint" id="hand-hint" aria-live="polite"></div>` : ""}

      ${showKb ? `
      <div class="kb-guide" id="kb-guide">
        <div class="hands-slot" id="hands-slot"></div>
        <div class="keyboard-wrap" id="keyboard-wrap">
          <div id="vkeyboard"></div>
        </div>
      </div>` : ""}

      ${showLive ? `<div class="live-spark"><canvas id="spark-canvas" width="600" height="48" aria-hidden="true"></canvas></div>` : ""}

      <div class="result-panel card" id="result-panel" hidden></div>
      <canvas id="confetti-canvas" class="confetti-canvas" aria-hidden="true"></canvas>
    </div>
  `;

  const streamEl = root.querySelector("#char-stream");
  const hintEl = root.querySelector("#typing-hint");
  const liveEl = root.querySelector("#session-live");
  const barEl = root.querySelector("#session-bar");
  const kbEl = root.querySelector("#vkeyboard");
  const handEl = root.querySelector("#hand-hint");
  const handsSlot = root.querySelector("#hands-slot");
  const resultEl = root.querySelector("#result-panel");
  const areaEl = root.querySelector("#typing-area");
  const comboPop = root.querySelector("#combo-pop");
  const sparkCanvas = root.querySelector("#spark-canvas");
  const bossFill = root.querySelector("#boss-fill");
  const bossTime = root.querySelector("#boss-time");
  const mobileInput = root.querySelector("#mobile-input");
  const isTouch = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;

  if (showKb && kbEl) {
    renderKeyboard(kbEl, {
      lang: kbLang,
      nextChar: config.text[0] || null,
      showFingerIcon,
    });
  }
  if (showHands && handsSlot) renderHands(handsSlot, { nextChar: config.text[0] || null, lang: kbLang });
  if (config.text[0] && handEl) handEl.innerHTML = handHintHtml(config.text[0], kbLang, L("space"));

  const spans = [];
  let lastStatus = [];
  let lastIndex = 0;
  let lastLineTop = -1;
  let lastNextChar = null;
  let lastSparkAt = -1;
  let lastComboPop = 0;
  const wpmSamples = [];

  function mountStream(chars, status, index) {
    const frag = document.createDocumentFragment();
    chars.forEach((ch, i) => {
      const span = document.createElement("span");
      span.className = "ch";
      if (ch === "\n") {
        span.textContent = "↵";
        span.dataset.nl = "1";
        span.classList.add("is-nl");
      } else if (ch === " ") {
        span.textContent = " ";
        span.dataset.space = "1";
      } else {
        span.textContent = ch;
      }
      if (status[i] === "correct") span.classList.add("is-correct");
      else if (status[i] === "incorrect") span.classList.add("is-wrong");
      if (i === index) span.classList.add("is-current");
      frag.appendChild(span);
      spans.push(span);
    });
    streamEl.appendChild(frag);
    lastStatus = status.slice();
    lastIndex = index;
    lastLineTop = spans[index]?.offsetTop ?? -1;
  }

  /** Incremental repaint: only changed classes, no innerHTML rebuild. */
  function updateStream(status, index) {
    if (spans.length !== status.length) return;
    for (let i = 0; i < status.length; i++) {
      if (status[i] === lastStatus[i]) continue;
      const span = spans[i];
      span.classList.toggle("is-correct", status[i] === "correct");
      span.classList.toggle("is-wrong", status[i] === "incorrect");
      lastStatus[i] = status[i];
    }
    if (index !== lastIndex) {
      spans[lastIndex]?.classList.remove("is-current");
      spans[index]?.classList.add("is-current");
      lastIndex = index;
    }
    const cur = spans[index];
    if (!cur) return;
    // Only scroll when the caret moves to a different visual line.
    if (cur.offsetTop !== lastLineTop) {
      lastLineTop = cur.offsetTop;
      const rect = cur.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      if (rect.top < 90 || rect.bottom > vh - 90) {
        cur.scrollIntoView({ block: "center", behavior: "auto" });
      }
    }
  }

  function paintLive(result) {
    if (!liveEl) return;
    const set = (k, v) => {
      const el = liveEl.querySelector(`[data-m="${k}"]`);
      if (el) el.textContent = v;
    };
    set("wpm", result.wpm);
    set("acc", `${result.accuracy}%`);
    set("time", formatDuration(result.durationMs));
    set("err", result.totalErrors);
    set("combo", result.combo || 0);
    const comboEl = liveEl.querySelector('[data-m="combo"]');
    comboEl?.parentElement.classList.toggle("is-hot", (result.combo || 0) >= 10);
  }

  function paintSpark(wpm) {
    if (!sparkCanvas) return;
    wpmSamples.push(wpm);
    if (wpmSamples.length > 60) wpmSamples.shift();
    const ctx = sparkCanvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = sparkCanvas.clientWidth || 600;
    const h = 48;
    sparkCanvas.width = w * dpr;
    sparkCanvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (wpmSamples.length < 2) return;
    const max = Math.max(...wpmSamples, 10);
    const accent = getComputedStyle(document.body).getPropertyValue("--accent").trim() || "#2dd4bf";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const rtl = contentDir === "rtl";
    wpmSamples.forEach((v, i) => {
      const ratio = i / Math.max(wpmSamples.length - 1, 1);
      const x = rtl ? w - w * ratio : w * ratio;
      const y = h - (v / max) * (h - 6) - 3;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  function paintBoss(remainingMs, totalMs) {
    if (!bossFill) return;
    const pct = Math.max(0, Math.min(100, (remainingMs / Math.max(totalMs, 1)) * 100));
    bossFill.style.width = `${pct}%`;
    bossFill.classList.toggle("is-low", pct < 25);
    if (bossTime) bossTime.textContent = formatDuration(remainingMs);
  }

  function flashReject() {
    areaEl.classList.remove("is-reject");
    void areaEl.offsetWidth;
    areaEl.classList.add("is-reject");
  }

  function showComboPop(n) {
    if (!comboPop || n < 5) return;
    comboPop.hidden = false;
    comboPop.textContent = `×${n}`;
    comboPop.classList.remove("is-show");
    void comboPop.offsetWidth;
    comboPop.classList.add("is-show");
    window.setTimeout(() => { comboPop.hidden = true; }, 600);
  }

  function syncGuides(nextChar) {
    if (nextChar === lastNextChar) return;
    lastNextChar = nextChar;
    if (showKb && kbEl) {
      updateNextKey(kbEl, { lang: kbLang, nextChar, showFingerIcon });
    }
    if (showHands && handsSlot) updateHands(handsSlot, { nextChar, lang: kbLang });
    if (nextChar && handEl) handEl.innerHTML = handHintHtml(nextChar, kbLang, L("space"));
  }

  function onUpdate(u) {
    updateStream(u.status, u.index);
    paintLive(u.result);
    if (barEl) barEl.style.width = `${Math.round(u.progress * 100)}%`;
    syncGuides(u.nextChar);
    if (u.index > 0 && hintEl) hintEl.hidden = true;
    if (u.rejected) flashReject();
    if (showLive && u.result.durationMs - lastSparkAt >= 1000) {
      lastSparkAt = u.result.durationMs;
      paintSpark(u.result.wpm);
    }
    if (isBoss) paintBoss(u.remainingMs, timeLimitMs);
    const combo = u.result.combo || 0;
    if (combo < 10) lastComboPop = 0;
    if (combo >= 10 && combo % 10 === 0 && combo !== lastComboPop) {
      lastComboPop = combo;
      showComboPop(combo);
    }
  }

  controller = new SessionController(config, {
    onUpdate,
    onComplete(result) {
      showResult(result);
    },
  });

  mountStream(controller.chars, controller.status, 0);
  paintLive(controller.getResult());
  if (isBoss) paintBoss(timeLimitMs, timeLimitMs);

  keyHandler = (e) => {
    // Result shortcuts stay active after the session ends.
    if (!resultEl.hidden) {
      if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        renderSession(root, routeName, params);
      } else if (e.key === "Escape") {
        e.preventDefault();
        navigate(isLesson ? "curriculum" : "practice");
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      destroySession();
      navigate(isLesson ? "curriculum" : "practice");
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey || e.key === "Tab") return;

    if (e.target === mobileInput) {
      if (e.key === "Backspace") {
        e.preventDefault();
        controller?.handleKey("Backspace");
      } else if (e.key === "Enter") {
        e.preventDefault();
        controller?.handleKey("Enter");
      }
      // Single characters are handled by the input event (IME-safe).
      return;
    }

    const key = e.key === "Enter"
      ? "Enter"
      : e.key === "Backspace"
        ? "Backspace"
        : e.key === " " || e.code === "Space"
          ? " "
          : e.key;
    if (key !== "Enter" && key !== "Backspace" && key.length !== 1) return;
    e.preventDefault();
    controller?.handleKey(key);
  };
  document.addEventListener("keydown", keyHandler);

  function focusInput() {
    if (isTouch && mobileInput) {
      mobileInput.focus({ preventScroll: true });
    } else {
      areaEl.focus({ preventScroll: true });
    }
  }

  areaEl.addEventListener("click", focusInput);
  areaEl.addEventListener("pointerdown", (e) => {
    if (!isTouch) return;
    // Let touch users open the OS keyboard without scrolling the page.
    e.preventDefault();
    focusInput();
  });

  let composing = false;
  function flushMobileInput() {
    if (!mobileInput) return;
    const value = mobileInput.value;
    if (!value) return;
    mobileInput.value = "";
    for (const ch of Array.from(value)) {
      if (ch === "\n") controller?.handleKey("Enter");
      else controller?.handleKey(ch);
    }
  }
  mobileInput?.addEventListener("compositionstart", () => { composing = true; });
  mobileInput?.addEventListener("compositionend", () => { composing = false; flushMobileInput(); });
  mobileInput?.addEventListener("input", () => { if (!composing) flushMobileInput(); });

  if (isTouch && hintEl) hintEl.textContent = L("tapToType");
  focusInput();

  root.querySelector("[data-exit]")?.addEventListener("click", () => {
    destroySession();
    navigate(isLesson ? "curriculum" : "practice");
  });

  function showResult(result) {
    if (!resultEl.hidden) return;
    resultEl.hidden = false;

    const persisted = persistSessionResult({
      lang,
      mode: isLesson ? "lesson" : sessionMode,
      lessonIndex,
      result,
    });

    // Session is over: stop the engine/timer, keep the key handler for R/Esc.
    controller?.destroy();
    controller = null;

    if (result.passed) {
      const canvas = root.querySelector("#confetti-canvas");
      burstConfetti(canvas, { count: result.stars >= 3 ? 120 : 70 });
    }

    const mx = result.maxCombo || 0;
    const errKeys = (result.errorChars || []).slice(0, 6);
    const achHtml = (persisted.newAchievements || []).map((id) => {
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      if (!a) return "";
      return `<div class="ach-toast"><span class="ach-icon">${a.icon}</span><div><strong>${achievementLabel(a, lang)}</strong><span>${achievementDesc(a, lang)}</span></div></div>`;
    }).join("");

    resultEl.innerHTML = `
      <div class="result-inner ${result.passed ? "is-pass" : "is-fail"}">
        <div class="result-badge">${result.passed ? L("pass") : L("fail")}</div>
        <h2 class="result-title">${L("sessionDone")}</h2>
        ${persisted.isPb ? `<div class="pb-banner">🏆 ${lang === "fa" ? "رکورد جدید سرعت!" : "New speed record!"}</div>` : ""}
        ${result.stars ? `<div class="result-stars">${"★".repeat(result.stars)}${"☆".repeat(3 - result.stars)}</div>` : ""}

        <div class="xp-line">
          <span class="xp-badge">+${persisted.xpGain} XP</span>
          <span class="xp-level">Lv ${persisted.level.level} · ${titleForLevel(persisted.level.level, lang)}</span>
          <div class="xp-bar"><i style="width:${Math.round(persisted.level.progress * 100)}%"></i></div>
        </div>

        <div class="result-grid">
          <div class="result-cell is-hero"><span>${L("wpm")}</span><strong>${result.wpm}</strong></div>
          <div class="result-cell"><span>${L("accuracy")}</span><strong>${result.accuracy}%</strong></div>
          <div class="result-cell"><span>${L("combo")}</span><strong>×${mx}</strong></div>
          <div class="result-cell"><span>${L("cpm")}</span><strong>${result.cpm}</strong></div>
          <div class="result-cell"><span>${L("time")}</span><strong>${formatDuration(result.durationMs)}</strong></div>
          <div class="result-cell"><span>${L("corrected")}</span><strong>${result.correctedErrors}</strong></div>
          <div class="result-cell"><span>${L("remaining")}</span><strong>${result.incorrectChars}</strong></div>
          <div class="result-cell"><span>${L("score")}</span><strong>${result.score}</strong></div>
        </div>

        ${errKeys.length ? `
          <div class="error-keys">
            <span class="error-keys-label">${lang === "fa" ? "کلیدهای پرخطا" : "Most missed keys"}</span>
            ${errKeys.map((e) => `<span class="error-key-chip" title="${e.misses}×">${e.ch === " " ? "␣" : e.ch}</span>`).join("")}
          </div>` : ""}
        ${achHtml ? `<div class="ach-list">${achHtml}</div>` : ""}

        <div class="result-actions">
          <button type="button" class="btn btn-primary" data-again>${L("practiceAgain")} <kbd>R</kbd></button>
          ${isLesson && result.passed ? `<button type="button" class="btn btn-accent" data-next>${L("goToNext")}</button>` : ""}
          <button type="button" class="btn btn-ghost" data-exit2>${isLesson ? L("curriculum") : L("practice")}</button>
        </div>
      </div>
    `;

    resultEl.querySelector("[data-again]")?.addEventListener("click", () => {
      renderSession(root, routeName, params);
    });
    resultEl.querySelector("[data-next]")?.addEventListener("click", () => {
      const lessons = getLessons(lang);
      const next = lessonIndex + 1;
      if (next < lessons.length) navigate("lesson", [lang, String(next)]);
      else navigate("curriculum");
    });
    resultEl.querySelector("[data-exit2]")?.addEventListener("click", () => {
      navigate(isLesson ? "curriculum" : "practice");
    });

    resultEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}
