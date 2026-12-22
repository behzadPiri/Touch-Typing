/** Session persistence: progress, history, achievements, XP. No DOM. */

import {
  state, saveLessonResult, appendSessionRecord, getLessons, recordKeyStats, addXp,
} from "../../state.js";
import { computeSessionXp, levelFromXp } from "../../xp.js";

export function persistSessionResult({ lang, mode, lessonIndex, result }) {
  const isLesson = mode === "lesson";

  if (isLesson && result.passed) {
    saveLessonResult(lang, lessonIndex, result);
  }
  if (result.keyStats) recordKeyStats(result.keyStats);

  const prevBest = state.history
    .filter((h) => h.lang === lang)
    .reduce((m, h) => Math.max(m, h.wpm || 0), 0);
  const isPb = result.wpm > prevBest && result.wpm > 0;

  const newAchievements = appendSessionRecord({
    ts: Date.now(),
    lang,
    mode: isLesson ? "lesson" : mode,
    lessonId: isLesson ? getLessons(lang)[lessonIndex]?.id : null,
    wpm: result.wpm,
    cpm: result.cpm,
    accuracy: result.accuracy,
    score: result.score,
    stars: result.stars,
    durationMs: result.durationMs,
    totalErrors: result.totalErrors,
    correctedErrors: result.correctedErrors,
    passed: result.passed,
    maxCombo: result.maxCombo || 0,
  }) || [];

  const xpGain = computeSessionXp(result, result.maxCombo || 0);
  const newXp = addXp(xpGain);

  return {
    isPb,
    newAchievements,
    xpGain,
    level: levelFromXp(newXp),
  };
}
