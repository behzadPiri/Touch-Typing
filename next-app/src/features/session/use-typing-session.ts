"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  buildLessonText,
  buildPracticeText,
  resolveContentDir,
  resolveContentLang,
} from "@/lib/content";
import { normalizeTypingText } from "@/lib/normalize-text";
import { weakKeys } from "@/lib/streak";
import { getLessonsForLang, useApp } from "@/lib/store";
import type { Lang, SessionMode, SessionResult } from "@/lib/types";
import { TypingEngine, type EngineUpdate } from "@/lib/typing-engine";

export interface UseTypingSessionOptions {
  mode: "lesson" | "practice";
  lang: Lang;
  lessonIndex?: number;
  source?: string;
  level?: string;
  length?: string;
  sessionMode?: "normal" | "zen" | "boss";
  duration?: number;
}

export interface SessionMeta {
  xpGain: number;
  newAchievements: string[];
  level: number;
}

/**
 * Session domain hook: content resolution, engine lifecycle, input handling,
 * persistence and navigation. The view only renders the returned state.
 */
export function useTypingSession({
  mode,
  lang,
  lessonIndex = 0,
  source = "sentences",
  level = "easy",
  length = "medium",
  sessionMode = "normal",
  duration = 60,
}: UseTypingSessionOptions) {
  const router = useRouter();
  const { state, settings, hydrated, recordSession } = useApp();

  const lessons = useMemo(() => getLessonsForLang(lang), [lang]);
  const lesson = mode === "lesson" ? lessons[lessonIndex] ?? null : null;

  const [runId, setRunId] = useState(0);
  const [text, setText] = useState("");
  const [view, setView] = useState<EngineUpdate | null>(null);
  const [result, setResult] = useState<SessionResult | null>(null);
  const [meta, setMeta] = useState<SessionMeta | null>(null);

  const engineRef = useRef<TypingEngine | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const settingsRef = useRef(settings);
  const recordRef = useRef(recordSession);
  const resultRef = useRef<SessionResult | null>(null);
  const sourceRef = useRef(state.keyStats);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    recordRef.current = recordSession;
  }, [recordSession]);

  useEffect(() => {
    sourceRef.current = state.keyStats;
  }, [state.keyStats]);

  const bossSeconds = Math.max(1, duration || 60);
  const timeLimitMs =
    mode === "practice" && sessionMode === "boss" ? bossSeconds * 1000 : 0;

  const contentLang: Lang =
    mode === "lesson" ? lang : resolveContentLang(source, lang, text);
  const contentDir =
    mode === "lesson"
      ? lang === "fa"
        ? "rtl"
        : "ltr"
      : resolveContentDir(source, lang, text);
  const exitHref = mode === "lesson" ? "/curriculum" : "/practice";

  const restart = useCallback(() => {
    resultRef.current = null;
    setResult(null);
    setMeta(null);
    setView(null);
    setRunId((value) => value + 1);
  }, []);

  // Build the session text. A new run regenerates randomized content.
  useEffect(() => {
    if (!hydrated) return;
    resultRef.current = null;
    /* eslint-disable react-hooks/set-state-in-effect */
    setResult(null);
    setMeta(null);
    /* eslint-enable react-hooks/set-state-in-effect */

    let nextText = "";
    if (mode === "lesson") {
      const target = getLessonsForLang(lang)[lessonIndex];
      nextText = target ? buildLessonText(target) : "Practice makes perfect.";
    } else {
      nextText = buildPracticeText({
        practiceLang: lang,
        level,
        source,
        length,
        customText: settingsRef.current.customText,
        weakChars:
          source === "weak"
            ? weakKeys(sourceRef.current, 20, 2)
                .map((item) => item.ch)
                .join("")
            : undefined,
      });
    }
    setText(normalizeTypingText(nextText));
  }, [hydrated, mode, lang, lessonIndex, source, level, length, runId]);

  // Create the engine for the current text/run.
  useEffect(() => {
    if (!text || !hydrated) return;
    const targetLesson =
      mode === "lesson" ? getLessonsForLang(lang)[lessonIndex] : null;
    const engine = new TypingEngine({
      text,
      lang: contentLang,
      caseSensitive: settingsRef.current.caseSensitive,
      soundEnabled: settingsRef.current.soundEnabled,
      strictMode: settingsRef.current.strictMode,
      minWpm: targetLesson?.minWpm || 0,
      minAccuracy: targetLesson?.minAccuracy || 0,
      timeLimitMs,
      onUpdate: (update) => setView(update),
      onComplete: (sessionResult) => {
        if (resultRef.current) return;
        resultRef.current = sessionResult;
        const nextMeta = recordRef.current({
          result: sessionResult,
          lang: contentLang,
          mode: (mode === "lesson" ? "lesson" : sessionMode) as SessionMode,
          lessonId: targetLesson?.id || null,
          lessonIndex: mode === "lesson" ? lessonIndex : undefined,
        });
        setResult(sessionResult);
        setMeta(nextMeta);
      },
    });
    engineRef.current = engine;
    const chars = Array.from(text);
    setView({
      index: 0,
      status: chars.map(() => "pending" as const),
      chars,
      remainingMs: timeLimitMs,
      progress: 0,
      result: engine.snapshot(),
      finished: false,
      nextChar: chars[0] || null,
      combo: 0,
    });

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [text, hydrated, contentLang, mode, sessionMode, timeLimitMs, lessonIndex, lang, runId]);

  // On touch devices, focus the hidden input so the soft keyboard opens.
  useEffect(() => {
    if (!hydrated || result) return;
    if (typeof window === "undefined") return;
    if (!window.matchMedia?.("(pointer: coarse)").matches) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [hydrated, result, runId]);

  const handleKey = useCallback(
    (key: string) => {
      if (resultRef.current) return;
      const engine = engineRef.current;
      if (!engine) return;
      const outcome = engine.handleKey(key);
      if (outcome.aborted) router.push(exitHref);
    },
    [router, exitHref],
  );

  // Physical keyboard: typing plus result shortcuts (R / Enter / Esc).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (result) {
        if (event.key === "r" || event.key === "R") {
          event.preventDefault();
          restart();
          return;
        }
        if (
          event.key === "Enter" &&
          mode === "lesson" &&
          result.passed &&
          lessonIndex + 1 < lessons.length
        ) {
          event.preventDefault();
          router.push(`/lesson/${lang}/${lessonIndex + 1}`);
          return;
        }
        if (event.key === "Escape") {
          event.preventDefault();
          router.push(exitHref);
          return;
        }
        return;
      }

      // The hidden mobile input owns the event when it has focus.
      if (event.target === inputRef.current) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Tab") return;

      const allowed =
        event.key.length === 1 ||
        event.key === "Backspace" ||
        event.key === "Enter" ||
        event.key === "Escape";
      if (!allowed) return;

      event.preventDefault();
      handleKey(event.key);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    result,
    restart,
    router,
    exitHref,
    mode,
    lessonIndex,
    lessons.length,
    lang,
    handleKey,
  ]);

  const handleInput = useCallback(
    (value: string) => {
      if (!value) return;
      for (const ch of Array.from(value)) {
        if (ch === "\r") continue;
        if (ch === "\n") handleKey("Enter");
        else handleKey(ch);
      }
    },
    [handleKey],
  );

  const handleInputKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLInputElement>) => {
      if (resultRef.current) return;
      if (
        event.key === "Backspace" ||
        event.key === "Enter" ||
        event.key === "Escape"
      ) {
        event.preventDefault();
        event.stopPropagation();
        handleKey(event.key);
      }
    },
    [handleKey],
  );

  const handleBeforeInput = useCallback(
    (event: FormEvent<HTMLInputElement>) => {
      if (resultRef.current) return;
      const native = event.nativeEvent as InputEvent;
      if (
        native.inputType === "deleteContentBackward" ||
        native.inputType === "deleteContentForward"
      ) {
        event.preventDefault();
        handleKey("Backspace");
      }
    },
    [handleKey],
  );

  const focusInput = useCallback(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  const continueNext = useCallback(() => {
    if (mode === "lesson") {
      const nextIndex = lessonIndex + 1;
      if (nextIndex < lessons.length) {
        router.push(`/lesson/${lang}/${nextIndex}`);
        return;
      }
    }
    router.push(exitHref);
  }, [mode, lessonIndex, lessons.length, router, lang, exitHref]);

  const chars = view?.chars || Array.from(text);
  const nextChar = result ? null : view ? view.nextChar : chars[0] || null;

  return {
    hydrated,
    settings,
    lesson,
    lessons,
    text,
    view,
    result,
    meta,
    contentLang,
    contentDir,
    timeLimitMs,
    chars,
    nextChar,
    combo: view?.combo ?? 0,
    progress: Math.round((view?.progress || 0) * 1000) / 10,
    remaining: view ? view.remainingMs : timeLimitMs,
    inputRef,
    handleInput,
    handleInputKeyDown,
    handleBeforeInput,
    focusInput,
    restart,
    continueNext,
    exit: () => router.push(exitHref),
  };
}
