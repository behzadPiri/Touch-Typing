"use client";

import { ACHIEVEMENTS, achievementLabel } from "@/lib/achievements";
import { formatDuration } from "@/lib/scoring";
import type { Lang, SessionResult } from "@/lib/types";
import { Badge, Button, Card, cn, Stars } from "@/components/ui";
import { useT } from "@/lib/store";
import type { SessionMeta } from "./use-typing-session";

export function ResultPanel({
  result,
  meta,
  lessonIndex,
  lessonCount,
  mode,
  lang,
  onRestart,
  onNext,
  onExit,
}: {
  result: SessionResult;
  meta: SessionMeta | null;
  lessonIndex: number;
  lessonCount: number;
  mode: "lesson" | "practice";
  lang: Lang;
  onRestart: () => void;
  onNext: () => void;
  onExit: () => void;
}) {
  const t = useT();
  const passed = result.passed;
  const canContinue = mode === "lesson" && passed && lessonIndex + 1 < lessonCount;
  const newly = (meta?.newAchievements || [])
    .map((id) => ACHIEVEMENTS.find((achievement) => achievement.id === id))
    .filter((achievement): achievement is NonNullable<typeof achievement> => Boolean(achievement));

  return (
    <div className="mx-auto max-w-2xl space-y-4 fade-in">
      <Card className="result-panel overflow-hidden">
        <div
          className={cn(
            "border-b border-line px-6 py-7 text-center",
            passed ? "bg-accent-soft" : "bg-warn/10",
          )}
        >
          <div className="mb-2 flex justify-center">
            <Stars count={result.stars} className="text-3xl" />
          </div>
          <h2 className="text-2xl font-bold text-ink">
            {passed ? t("sessionDone") : t("needWork")}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {passed
              ? t("pass")
              : result.timedOut
                ? `${t("time")} — ${Math.round(result.progress)}%`
                : t("almost")}
          </p>
          {meta?.xpGain ? (
            <Badge tone="accent" className="mt-3">
              +{meta.xpGain} XP · {t("level")} {meta.level}
            </Badge>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
          {[
            { label: t("wpm"), value: result.wpm, suffix: "wpm" },
            { label: t("accuracy"), value: `${result.accuracy}%` },
            { label: t("errors"), value: result.totalErrors },
            { label: t("score"), value: result.score },
          ].map((item) => (
            <div key={item.label} className="bg-surface px-3 py-4 text-center">
              <p className="text-[10px] text-muted">{item.label}</p>
              <p className="mt-1 text-xl font-bold tabular-nums text-ink">
                {item.value}
                {item.suffix ? (
                  <span className="ms-1 text-[9px] font-normal text-faint">{item.suffix}</span>
                ) : null}
              </p>
            </div>
          ))}
        </div>

        <div className="space-y-4 p-5">
          <div className="flex items-center justify-between gap-3 text-xs text-muted">
            <span>
              {t("correct")}: <strong className="text-ok">{result.correctChars}</strong>
            </span>
            <span>
              {t("wrong")}: <strong className="text-err">{result.incorrectChars}</strong>
            </span>
            <span>
              {t("time")}: <strong className="text-ink">{formatDuration(result.durationMs)}</strong>
            </span>
          </div>

          {result.errorChars.length ? (
            <div>
              <p className="mb-2 text-xs font-semibold text-muted">{t("weakKeys")}</p>
              <div className="flex flex-wrap gap-1.5">
                {result.errorChars.map((item) => (
                  <span
                    key={item.ch}
                    className="inline-flex items-center gap-1 rounded-lg border border-err/30 bg-err/10 px-2 py-1 font-mono text-xs text-err"
                  >
                    {item.ch === " " ? "␠" : item.ch}
                    <span className="text-[10px] opacity-70">×{item.misses}</span>
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {newly.length ? (
            <div className="rounded-xl border border-accent/30 bg-accent-soft p-3">
              <p className="mb-1 text-xs font-semibold text-accent">{t("achievements")}</p>
              <div className="flex flex-wrap gap-2">
                {newly.map((achievement) => (
                  <span key={achievement.id} className="text-xs text-ink">
                    {achievement.icon} {achievementLabel(achievement, lang)}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2 pt-1">
            {canContinue ? (
              <Button onClick={onNext}>
                {t("goToNext")}{" "}
                <kbd className="rounded border border-on-accent/30 px-1 text-[10px]">↵</kbd>
              </Button>
            ) : null}
            <Button variant={passed ? "secondary" : "primary"} onClick={onRestart}>
              {t("tryAgain")} <kbd className="rounded border border-line px-1 text-[10px]">R</kbd>
            </Button>
            <Button variant="ghost" onClick={onExit}>
              {t("back")}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
