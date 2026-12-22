"use client";

import Link from "next/link";
import { CheckIcon, LockIcon, PlayIcon } from "@/components/icons";
import { Badge, Card, PageHeader, ProgressBar, Segmented, Stars, StatTile } from "@/components/ui";
import { getLessonsForLang, useApp, useT } from "@/lib/store";
import type { Lang } from "@/lib/types";

export default function CurriculumPage() {
  const { state, lang, setLang, isLessonUnlocked, firstUnfinishedIndex } = useApp();
  const t = useT();
  const lessons = getLessonsForLang(lang);
  const progress = state.progress[lang];
  const passedCount = lessons.filter((lesson) => progress.scores[lesson.id]?.passed).length;
  const percent = Math.round((passedCount / Math.max(1, lessons.length)) * 100);
  const nextUnfinished = firstUnfinishedIndex(lang);
  const allDone = nextUnfinished < 0;
  const nextIndex = allDone ? 0 : nextUnfinished;
  const totalStars = lessons.reduce((sum, lesson) => sum + (progress.scores[lesson.id]?.stars || 0), 0);
  const langHistory = state.history.filter((row) => row.lang === lang);
  const bestWpm = langHistory.length ? Math.max(...langHistory.map((row) => row.wpm || 0)) : 0;

  return (
    <div>
      <PageHeader
        eyebrow={t("curriculum")}
        title={lang === "fa" ? "مسیر مرحله‌به‌مرحله" : "A stage-by-stage path"}
        subtitle={
          lang === "fa"
            ? "از جایگاه پایه انگشت‌ها شروع کن. هر مرحله با رسیدن به حداقل سرعت و دقت باز می‌شود."
            : "Start with home-row fundamentals. Each stage unlocks when you reach its speed and accuracy target."
        }
        actions={
          <Segmented
            ariaLabel={t("language")}
            value={lang}
            onChange={(value) => setLang(value as Lang)}
            options={[
              { value: "fa", label: t("faTrack") },
              { value: "en", label: t("enTrack") },
            ]}
          />
        }
      />

      <div className="mb-4 grid gap-2 grid-cols-2 lg:grid-cols-4">
        <StatTile label={t("complete")} value={`${passedCount}/${lessons.length}`} accent />
        <StatTile label={t("stars")} value={totalStars} suffix={`/ ${lessons.length * 3}`} />
        <StatTile label={t("bestWpm")} value={bestWpm} suffix="wpm" />
        <StatTile label={t("target")} value={`${lessons[nextIndex]?.minWpm || 0} wpm`} hint={`${lessons[nextIndex]?.minAccuracy || 0}% ${t("accuracy")}`} />
      </div>

      <Card className="mb-4 overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-muted">
              {lang === "fa" ? "پیشرفت مسیر" : "Path progress"} · {percent}%
            </p>
            <p className="mt-0.5 truncate text-sm font-bold text-ink">
              {lessons[nextIndex]?.title}
            </p>
          </div>
          <Link
            href={`/lesson/${lang}/${nextIndex}`}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-xs font-bold text-on-accent hover:bg-accent-strong"
          >
            <PlayIcon className="h-4 w-4" />
            {allDone ? t("review") : t("continue")}
          </Link>
        </div>
        <div className="p-4">
          <ProgressBar value={percent} />
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {lessons.map((lesson, index) => {
          const unlocked = isLessonUnlocked(lang, index);
          const score = progress.scores[lesson.id];
          const isNext = index === nextIndex && !score?.passed;

          return (
            <Card
              key={lesson.id}
              className={`relative flex flex-col p-4 transition-colors ${
                unlocked ? "hover:border-line-strong" : "opacity-70"
              } ${isNext ? "ring-1 ring-accent/50" : ""}`}
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-bold ${
                      score?.passed
                        ? "bg-ok/15 text-ok"
                        : unlocked
                          ? "bg-accent-soft text-accent"
                          : "bg-surface-3 text-faint"
                    }`}
                  >
                    {score?.passed ? <CheckIcon className="h-4 w-4" /> : unlocked ? index + 1 : <LockIcon className="h-4 w-4" />}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[10px] text-faint">
                      {t("level")} {String(index + 1).padStart(2, "0")} · {lesson.type}
                    </p>
                    <h3 className="truncate text-sm font-bold text-ink">{lesson.title}</h3>
                  </div>
                </div>
                {isNext ? <Badge tone="accent">{t("continue")}</Badge> : null}
                {score?.passed ? <Stars count={score.stars} className="text-xs" /> : null}
              </div>

              <p className="mb-3 line-clamp-2 min-h-9 text-[11px] leading-5 text-muted">
                {lesson.desc}
              </p>

              <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3">
                <div className="flex gap-3 text-[10px] text-faint">
                  <span>
                    <strong className="text-muted">{lesson.minWpm || 0}</strong> wpm
                  </span>
                  <span>
                    <strong className="text-muted">{lesson.minAccuracy || 0}%</strong> {t("accuracy")}
                  </span>
                  {score ? <span className="text-accent">{score.wpm} wpm</span> : null}
                </div>
                {unlocked ? (
                  <Link
                    href={`/lesson/${lang}/${index}`}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface-2 px-3 text-[11px] font-semibold text-ink hover:bg-surface-3"
                  >
                    {score?.passed ? t("retry") : t("start")}
                  </Link>
                ) : (
                  <span className="text-[10px] text-faint">{t("locked")}</span>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
