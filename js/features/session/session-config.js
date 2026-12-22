/** Session content/config resolution — no DOM, no engine. */

import { state, getLessons } from "../../state.js";
import { t } from "../../config.js";
import { buildPracticeText, resolveContentLang, resolveContentDir } from "../../ui/practice.js";
import { normalizeTypingText } from "../../normalize-text.js";

export function buildLessonText(lesson) {
  if (lesson.type === "intro") {
    const chars = lesson.chars || "";
    return (chars + " " + chars + " " + chars).trim();
  }
  if (lesson.type === "chars") {
    const chars = Array.from(lesson.chars || "");
    if (!chars.length) return "asdf";
    const groups = [];
    for (let g = 0; g < 8; g++) {
      const shuffled = [...chars].sort(() => Math.random() - 0.5);
      groups.push(shuffled.join(""));
    }
    return groups.join(" ");
  }
  if (lesson.type === "words") {
    const words = lesson.words || [];
    if (!words.length) return "hello world";
    const out = [];
    for (let i = 0; i < 12; i++) {
      out.push(words[Math.floor(Math.random() * words.length)]);
    }
    return out.join(" ");
  }
  if (lesson.type === "sentences") {
    const list = lesson.sentences || [];
    if (!list.length) return "Practice makes perfect.";
    return list[Math.floor(Math.random() * list.length)];
  }
  return lesson.chars || "asdf";
}

/**
 * Resolve everything the session view/controller needs from a route.
 * Returns null when the requested lesson does not exist.
 */
export function resolveSessionConfig(routeName, params) {
  const lang = params[0] === "en" || params[0] === "fa" ? params[0] : state.lang;
  const L = (k) => t(lang, k);

  let text = "";
  let title = "";
  let desc = "";
  let minWpm = 0;
  let minAccuracy = 0;
  let lessonIndex = -1;
  let mode = "practice";
  let timeLimitMs = 0;
  let sessionMode = "normal";
  let source = "sentences";

  if (routeName === "lesson") {
    mode = "lesson";
    const idxRaw = params[0] === "en" || params[0] === "fa" ? params[1] : params[0];
    lessonIndex = Number(idxRaw || 0);
    const lesson = getLessons(lang)[lessonIndex];
    if (!lesson) return null;
    title = lesson.title;
    desc = lesson.desc || "";
    minWpm = lesson.minWpm || 0;
    minAccuracy = lesson.minAccuracy || 0;
    text = normalizeTypingText(buildLessonText(lesson));
    source = "lesson";
  } else {
    const [, level = "easy", src = "sentences", length = "medium", dur = "0", sm = "normal"] = params;
    source = src;
    sessionMode = sm === "zen" || sm === "boss" ? sm : "normal";
    timeLimitMs = Number(dur) * 1000 || 0;
    if (sessionMode === "boss" && !timeLimitMs) timeLimitMs = 60000;
    title = sessionMode === "boss"
      ? (lang === "fa" ? "چالش زمانی" : "Timed Challenge")
      : sessionMode === "zen"
        ? (lang === "fa" ? "تمرکز محض" : "Focus Session")
        : L("freePractice");
    desc = sessionMode === "boss"
      ? (lang === "fa" ? "قبل از پایان زمان، متن را تمام کن!" : "Finish the text before time runs out!")
      : sessionMode === "zen"
        ? (lang === "fa" ? "فقط متن — بدون صفحه‌کلید و آمار" : "Text only — no keyboard, no stats")
        : "";
    text = normalizeTypingText(buildPracticeText({
      practiceLang: lang,
      level,
      practiceSource: source,
      practiceLength: length,
      customText: state.settings.customText,
    }));
  }

  // Safety: never leave empty or zero-width-only text
  if (!text || !Array.from(text).some((c) => c !== " " && c !== "\n")) {
    text = lang === "fa" ? "تمرین تایپ" : "typing practice";
  }

  const kbLang = mode === "lesson" ? lang : resolveContentLang(source, lang, text);
  const contentDir = mode === "lesson"
    ? (lang === "fa" ? "rtl" : "ltr")
    : resolveContentDir(source, lang, text);

  const caseSensitive = mode === "lesson"
    ? (getLessons(lang)[lessonIndex]?.caseSensitive ?? state.settings.caseSensitive)
    : (source === "code" ? true : state.settings.caseSensitive);

  const isZen = sessionMode === "zen";
  const isBoss = sessionMode === "boss";
  const showKb = !isZen && state.settings.showKeyboard !== false;
  const showHands = !isZen && state.settings.showFingerHint !== false && state.settings.showHandsDiagram !== false;
  const showLive = !isZen;

  return {
    lang,
    L,
    text,
    title,
    desc,
    minWpm,
    minAccuracy,
    lessonIndex,
    mode,
    timeLimitMs,
    sessionMode,
    source,
    kbLang,
    contentDir,
    caseSensitive,
    isZen,
    isBoss,
    showKb,
    showHands,
    showLive,
    soundEnabled: state.settings.soundEnabled,
    strictMode: state.settings.strictMode !== false,
    showFingerIcon: state.settings.showFingerIcon !== false,
  };
}
