"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { evaluateAchievements, type AchievementStats } from "./achievements";
import { t } from "./i18n";
import {
  DEFAULT_STATE,
  exportAllData,
  importAllData,
  loadPersistedState,
  persistState,
  resetEverythingState,
  resetProgressState,
} from "./storage";
import { computeStreak, mergeKeyStats } from "./streak";
import { computeSessionXp, levelFromXp } from "./xp";
import { setSoundFlags, setVolume } from "./audio";
import { FA_LESSONS } from "@/data/lessons/fa";
import { EN_LESSONS } from "@/data/lessons/en";
import type {
  Lang,
  Lesson,
  PersistedState,
  Progress,
  SessionMode,
  SessionResult,
  Settings,
} from "./types";

interface RecordSessionInput {
  result: SessionResult;
  lang: Lang;
  mode: SessionMode;
  lessonId?: string | null;
  lessonIndex?: number;
}

interface RecordSessionOutput {
  xpGain: number;
  newAchievements: string[];
  level: number;
}

interface AppContextValue {
  state: PersistedState;
  settings: Settings;
  hydrated: boolean;
  lang: Lang;
  dir: "rtl" | "ltr";
  setLang: (lang: Lang) => void;
  updateSettings: (partial: Partial<Settings>) => void;
  recordSession: (input: RecordSessionInput) => RecordSessionOutput;
  resetProgress: () => void;
  resetAll: () => void;
  importData: (payload: unknown) => void;
  exportData: () => ReturnType<typeof exportAllData>;
  getLessons: (lang?: Lang) => Lesson[];
  getProgress: (lang?: Lang) => Progress["fa"];
  isLessonUnlocked: (lang: Lang, index: number) => boolean;
  firstUnfinishedIndex: (lang: Lang) => number;
}

const AppContext = createContext<AppContextValue | null>(null);

export function getLessonsForLang(lang: Lang): Lesson[] {
  return lang === "fa" ? FA_LESSONS : EN_LESSONS;
}

function buildAchievementStats(
  history: PersistedState["history"],
  progress: Progress,
): AchievementStats {
  const faLessons = FA_LESSONS;
  const enLessons = EN_LESSONS;
  const { streak } = computeStreak(history);
  return {
    sessions: history.length,
    bestWpm: history.length ? Math.max(...history.map((row) => row.wpm || 0)) : 0,
    bestAccuracy: history.length
      ? Math.max(...history.map((row) => row.accuracy || 0))
      : 0,
    totalTimeMs: history.reduce((sum, row) => sum + (row.durationMs || 0), 0),
    streak,
    faComplete:
      faLessons.length > 0 &&
      faLessons.every((lesson) => progress.fa.scores[lesson.id]?.passed),
    enComplete:
      enLessons.length > 0 &&
      enLessons.every((lesson) => progress.en.scores[lesson.id]?.passed),
    perfectLessons: history.filter((row) => row.accuracy === 100 && row.stars >= 3)
      .length,
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const loaded = loadPersistedState();
    stateRef.current = loaded;
    // Hydration is intentionally a mount-only effect: localStorage is not
    // available during SSR, and reading it in a render initializer would
    // cause a server/client hydration mismatch.
    /* eslint-disable react-hooks/set-state-in-effect */
    setState(loaded);
    setHydrated(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    persistState(state);
  }, [state, hydrated]);

  const lang = state.ui.lang;
  const dir = lang === "fa" ? "rtl" : "ltr";

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = dir;
    root.dataset.theme = state.settings.theme;
    root.dataset.fontSize = state.settings.fontSize;
  }, [lang, dir, state.settings.theme, state.settings.fontSize]);

  // Keep the Web Audio graph in sync with saved sound settings. The audio
  // module never creates an AudioContext here, so browsers do not block it
  // before the first key press.
  useEffect(() => {
    if (!hydrated) return;
    setVolume(state.settings.soundVolume);
    setSoundFlags({
      key: state.settings.soundEnabled && state.settings.keySound,
      error: state.settings.soundEnabled && state.settings.errorSound,
      complete: state.settings.soundEnabled && state.settings.completeSound,
    });
  }, [
    hydrated,
    state.settings.soundEnabled,
    state.settings.soundVolume,
    state.settings.keySound,
    state.settings.errorSound,
    state.settings.completeSound,
  ]);

  const value = useMemo<AppContextValue>(() => {
    const getLessons = (targetLang: Lang = lang) => getLessonsForLang(targetLang);

    const getProgress = (targetLang: Lang = lang) =>
      state.progress[targetLang] || { unlocked: 0, scores: {} };

    const isLessonUnlocked = (targetLang: Lang, index: number) => {
      if (index === 0) return true;
      return index <= getProgress(targetLang).unlocked;
    };

    const firstUnfinishedIndex = (targetLang: Lang) => {
      const lessons = getLessons(targetLang);
      const progress = getProgress(targetLang);
      for (let index = 0; index < lessons.length; index += 1) {
        if (!progress.scores[lessons[index].id]?.passed) return index;
      }
      return -1;
    };

    const setLang = (nextLang: Lang) => {
      setState((previous) => ({
        ...previous,
        ui: { ...previous.ui, lang: nextLang === "en" ? "en" : "fa" },
      }));
    };

    const updateSettings = (partial: Partial<Settings>) => {
      setState((previous) => ({
        ...previous,
        settings: { ...previous.settings, ...partial },
      }));
    };

    const recordSession = ({
      result,
      lang: sessionLang,
      mode,
      lessonId = null,
      lessonIndex,
    }: RecordSessionInput): RecordSessionOutput => {
      const previous = stateRef.current;
      const xpGain = computeSessionXp(result, result.maxCombo || 0);
      const record = {
        ts: Date.now(),
        lang: sessionLang,
        mode,
        lessonId,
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
      };
      const history = [...previous.history, record].slice(-200);
      let progress = previous.progress;

      if (
        mode === "lesson" &&
        result.passed &&
        lessonId &&
        typeof lessonIndex === "number"
      ) {
        const track = progress[sessionLang] || { unlocked: 0, scores: {} };
        const lessons = getLessons(sessionLang);
        const oldScore = track.scores[lessonId];
        const nextTrack = {
          unlocked:
            lessonIndex + 1 > track.unlocked
              ? Math.min(lessonIndex + 1, lessons.length)
              : track.unlocked,
          scores: {
            ...track.scores,
            [lessonId]: {
              stars: Math.max(oldScore?.stars || 0, result.stars || 0),
              wpm: Math.max(oldScore?.wpm || 0, result.wpm || 0),
              accuracy: Math.max(oldScore?.accuracy || 0, result.accuracy || 0),
              score: Math.max(oldScore?.score || 0, result.score || 0),
              completedAt: Date.now(),
              passed: true,
            },
          },
        };
        progress = { ...progress, [sessionLang]: nextTrack };
      }

      const keyStats = mergeKeyStats(previous.keyStats, result.keyStats || {});
      const newAchievements = evaluateAchievements(
        buildAchievementStats(history, progress),
        previous.achievements,
      );
      const nextXp = previous.xp + xpGain;
      const nextState: PersistedState = {
        ...previous,
        history,
        progress,
        keyStats,
        achievements: [...previous.achievements, ...newAchievements],
        xp: nextXp,
      };
      setState(nextState);

      return {
        xpGain,
        newAchievements,
        level: levelFromXp(nextXp).level,
      };
    };

    return {
      state,
      settings: state.settings,
      hydrated,
      lang,
      dir,
      setLang,
      updateSettings,
      recordSession,
      resetProgress: () => setState((previous) => resetProgressState(previous)),
      resetAll: () => setState(resetEverythingState()),
      importData: (payload: unknown) => setState(importAllData(payload)),
      exportData: () => exportAllData(stateRef.current),
      getLessons,
      getProgress,
      isLessonUnlocked,
      firstUnfinishedIndex,
    };
  }, [state, hydrated, lang, dir]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside AppProvider");
  return context;
}

export function useT() {
  const { lang } = useApp();
  return (key: string) => t(lang, key);
}
