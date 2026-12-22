"use client";

import dynamic from "next/dynamic";
import { FINGER_LABELS, fingersForChar } from "@/data/keyboard-layouts";
import { formatDuration } from "@/lib/scoring";
import { useT } from "@/lib/store";
import type { Lang } from "@/lib/types";
import { useTypingSession } from "@/features/session/use-typing-session";
import { ResultPanel } from "@/features/session/session-result";
import { CharStream } from "./char-stream";
import { Badge, Button, Card, cn, ProgressBar, StatTile } from "./ui";

// The keyboard and hands diagrams are heavy and only used inside a session.
const VirtualKeyboard = dynamic(
  () => import("./keyboard").then((mod) => mod.VirtualKeyboard),
  {
    ssr: false,
    loading: () => (
      <div className="h-36 animate-pulse rounded-lg bg-surface-2" aria-hidden="true" />
    ),
  },
);

const HandsDiagram = dynamic(
  () => import("./hands").then((mod) => mod.HandsDiagram),
  {
    ssr: false,
    loading: () => (
      <div className="h-24 w-44 animate-pulse rounded-lg bg-surface-2" aria-hidden="true" />
    ),
  },
);

export interface SessionViewProps {
  mode: "lesson" | "practice";
  lang: Lang;
  lessonIndex?: number;
  source?: string;
  level?: string;
  length?: string;
  sessionMode?: "normal" | "zen" | "boss";
  duration?: number;
  title?: string;
  subtitle?: string;
}

export function SessionView({
  mode,
  lang,
  lessonIndex = 0,
  source = "sentences",
  level = "easy",
  length = "medium",
  sessionMode = "normal",
  duration = 60,
  title,
  subtitle,
}: SessionViewProps) {
  const t = useT();
  const {
    hydrated,
    settings,
    lesson,
    lessons,
    view,
    result,
    meta,
    contentLang,
    contentDir,
    timeLimitMs,
    chars,
    nextChar,
    combo,
    progress,
    remaining,
    inputRef,
    handleInput,
    handleInputKeyDown,
    handleBeforeInput,
    focusInput,
    restart,
    continueNext,
    exit,
  } = useTypingSession({
    mode,
    lang,
    lessonIndex,
    source,
    level,
    length,
    sessionMode,
    duration,
  });

  const live = view?.result;
  const index = view?.index || 0;
  const status = view?.status || chars.map(() => "pending" as const);
  const nextKeyLabel =
    nextChar === "\n" ? t("enter") : nextChar === " " ? t("space") : nextChar || "—";
  const nextFingers = nextChar ? fingersForChar(nextChar, contentLang) : [];
  const nextFingerLabel = nextFingers
    .map((finger) => FINGER_LABELS[contentLang][finger])
    .filter(Boolean)
    .join(" + ");
  const sourceHintKey = `sourceHint${source.charAt(0).toUpperCase()}${source.slice(1)}`;
  const practiceSubtitle = t(sourceHintKey);
  const isZen = sessionMode === "zen" && mode === "practice";
  const isBoss = sessionMode === "boss" && mode === "practice";

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="h-10 w-48 animate-pulse rounded-lg bg-surface-2" />
        <div className="h-64 animate-pulse rounded-2xl border border-line bg-surface" />
      </div>
    );
  }

  if (mode === "lesson" && !lesson) {
    return (
      <Card className="mx-auto max-w-xl p-8 text-center">
        <p className="text-lg font-bold">{t("lessonNotFound")}</p>
        <Button className="mt-4" onClick={exit}>
          {t("back")}
        </Button>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* Hidden capture field: opens the soft keyboard on touch devices and
          receives composed characters without stealing physical-key handling. */}
      <input
        ref={inputRef}
        type="text"
        inputMode="text"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        aria-label={t("typingInput")}
        className="sr-only"
        onInput={(event) => {
          const value = event.currentTarget.value;
          if (!value) return;
          event.currentTarget.value = "";
          handleInput(value);
        }}
        onKeyDown={handleInputKeyDown}
        onBeforeInput={handleBeforeInput}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <Badge tone={mode === "lesson" ? "accent" : "neutral"}>
              {mode === "lesson"
                ? `${t("curriculum")} · ${lessonIndex + 1}/${lessons.length}`
                : t("freePractice")}
            </Badge>
            <Badge tone="neutral">
              {isBoss ? t("bossMode") : isZen ? t("zenMode") : t("normalMode")}
            </Badge>
            <Badge tone="neutral">{contentLang === "fa" ? "فارسی" : "English"}</Badge>
          </div>
          <h1 className="truncate text-xl font-bold text-ink sm:text-2xl">
            {title || lesson?.title || t("freePractice")}
          </h1>
          <p className="mt-1 line-clamp-2 text-xs leading-6 text-muted sm:text-sm">
            {subtitle || lesson?.desc || (mode === "practice" ? practiceSubtitle : t("sourceHintSentences"))}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="ghost" size="sm" onClick={exit}>
            {t("exit")} <kbd className="rounded border border-line px-1 text-[10px]">Esc</kbd>
          </Button>
        </div>
      </div>

      {!result ? (
        <>
          <div className={cn("grid gap-2", isZen ? "grid-cols-1" : "grid-cols-2 sm:grid-cols-4")}>
            {!isZen ? (
              <>
                <StatTile
                  label={t("wpm")}
                  value={live?.wpm || 0}
                  suffix="wpm"
                  accent
                  hint={`${live?.cpm || 0} cpm`}
                />
                <StatTile label={t("accuracy")} value={`${live?.accuracy ?? 100}%`} />
                <StatTile
                  label={t("time")}
                  value={formatDuration(live?.durationMs || 0)}
                  hint={
                    timeLimitMs
                      ? `${t("remaining")}: ${Math.ceil(remaining / 1000)}s`
                      : undefined
                  }
                />
                <StatTile
                  label={t("combo")}
                  value={combo}
                  hint={`${t("errors")}: ${live?.totalErrors || 0}`}
                />
              </>
            ) : null}
          </div>

          <Card className={cn("overflow-hidden", isZen && "mx-auto max-w-3xl")}>
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-2 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  {t("startTyping")}
                </span>
                {view && index === 0 ? (
                  <span className="hidden text-faint sm:inline">— {t("nextKey")}:</span>
                ) : null}
                {view && index === 0 ? (
                  <kbd className="rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-ink">
                    {nextKeyLabel}
                  </kbd>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="text-[11px] tabular-nums text-faint">{progress.toFixed(0)}%</span>
                <ProgressBar value={progress} className="h-1.5 w-24 sm:w-36" />
              </div>
            </div>

            <div className="p-3 sm:p-5" onPointerDown={focusInput}>
              <CharStream
                chars={chars}
                status={status}
                index={index}
                rtl={contentDir === "rtl"}
                lang={contentLang}
                className={cn(isZen && "min-h-[14rem] text-[1.4rem]")}
              />
              <p className="mt-2 text-[10px] text-faint sm:hidden">{t("tapToType")}</p>
            </div>

            {isBoss ? (
              <div className="border-t border-line px-4 py-3">
                <div className="mb-1 flex justify-between text-[11px] text-muted">
                  <span>{t("remaining")}</span>
                  <span className="tabular-nums">{Math.ceil(remaining / 1000)}s</span>
                </div>
                <ProgressBar
                  value={timeLimitMs ? (remaining / timeLimitMs) * 100 : 0}
                  color={remaining < 10000 ? "var(--err)" : undefined}
                />
              </div>
            ) : null}
          </Card>

          {!isZen ? (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
              <Card className="p-3 sm:p-4">
                {settings.showKeyboard ? (
                  <VirtualKeyboard
                    lang={contentLang}
                    nextChar={nextChar}
                    showFinger={settings.showFingerIcon}
                  />
                ) : (
                  <p className="py-6 text-center text-xs text-faint">{t("showKeyboard")}</p>
                )}
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-2.5 text-[11px]">
                  <span className="text-faint">{t("nextKey")}</span>
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-accent">{nextKeyLabel}</span>
                    {settings.showFingerHint && nextChar ? (
                      <span className="text-muted">
                        {t("finger")}: {nextFingerLabel}
                      </span>
                    ) : null}
                  </span>
                </div>
              </Card>

              <Card className="flex items-center justify-center p-3 sm:p-4">
                {settings.showHandsDiagram ? (
                  <HandsDiagram lang={contentLang} nextChar={nextChar} />
                ) : null}
              </Card>
            </div>
          ) : (
            <p className="text-center text-[11px] text-faint">
              {t("zenDesc")} — <kbd className="rounded border border-line px-1">Esc</kbd>{" "}
              {t("exit")}
            </p>
          )}
        </>
      ) : (
        <ResultPanel
          result={result}
          meta={meta}
          lessonIndex={lessonIndex}
          lessonCount={lessons.length}
          mode={mode}
          lang={lang}
          onRestart={restart}
          onNext={continueNext}
          onExit={exit}
        />
      )}
    </div>
  );
}
