"use client";

import Link from "next/link";
import { useMemo } from "react";
import { FlameIcon, KeyboardIcon, MapIcon, PlayIcon, SparkIcon } from "@/components/icons";
import { Badge, Card, ProgressBar, Stars, StatTile } from "@/components/ui";
import { formatDuration, summarizeHistory } from "@/lib/scoring";
import { computeStreak, sessionsToday } from "@/lib/streak";
import { getLessonsForLang, useApp, useT } from "@/lib/store";
import { levelFromXp, titleForLevel } from "@/lib/xp";
import type { Lang } from "@/lib/types";

const MODE_LABEL: Record<string, Record<Lang, string>> = {
  lesson: { fa: "مرحله", en: "Stage" },
  normal: { fa: "تمرین آزاد", en: "Practice" },
  zen: { fa: "تمرکز", en: "Zen" },
  boss: { fa: "چالش زمانی", en: "Timed" },
};

function PathCard({ lang }: { lang: Lang }) {
  const { state, firstUnfinishedIndex } = useApp();
  const t = useT();
  const lessons = getLessonsForLang(lang);
  const progress = state.progress[lang];
  const passed = lessons.filter((lesson) => progress.scores[lesson.id]?.passed).length;
  const percent = Math.round((passed / Math.max(1, lessons.length)) * 100);
  const unfinished = firstUnfinishedIndex(lang);
  const complete = unfinished < 0;
  const nextIndex = complete ? 0 : unfinished;
  const nextLesson = lessons[nextIndex];
  const isRtl = lang === "fa";

  return (
    <Card className="group relative overflow-hidden p-5 transition-colors hover:border-line-strong">
      <div className="absolute inset-x-0 top-0 h-1 bg-accent/70" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-soft text-sm font-bold text-accent">
              {lang === "fa" ? "فا" : "EN"}
            </span>
            <div>
              <h3 className="text-base font-bold text-ink">{lang === "fa" ? t("faTrack") : t("enTrack")}</h3>
              <p className="text-[11px] text-muted">
                {passed}/{lessons.length} {t("complete")}
              </p>
            </div>
          </div>
        </div>
        <Badge tone={percent === 100 ? "ok" : "neutral"}>{percent}%</Badge>
      </div>

      <div className="mt-4">
        <ProgressBar value={percent} />
      </div>

      <div className="mt-4 rounded-xl border border-line bg-surface-2/60 p-3">
        <p className="text-[10px] font-medium uppercase tracking-wide text-faint">
          {complete ? t("review") : t("continue")} · {nextIndex + 1}/{lessons.length}
        </p>
        <p className="mt-1 truncate text-sm font-semibold text-ink" dir={isRtl ? "rtl" : "ltr"}>
          {nextLesson?.title || "—"}
        </p>
        <p className="mt-0.5 line-clamp-1 text-[11px] text-muted" dir={isRtl ? "rtl" : "ltr"}>
          {nextLesson?.desc}
        </p>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <Link
          href={`/lesson/${lang}/${nextIndex}`}
          className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg bg-accent px-3 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-strong"
        >
          <PlayIcon className="h-4 w-4" />
          {complete ? t("review") : t("continue")}
        </Link>
        <Link
          href="/curriculum"
          className="inline-flex h-9 items-center justify-center rounded-lg border border-line px-3 text-xs font-semibold text-muted transition-colors hover:text-ink"
        >
          {t("curriculum")}
        </Link>
      </div>
    </Card>
  );
}

export default function HomePage() {
  const { state, lang, hydrated, firstUnfinishedIndex } = useApp();
  const t = useT();
  const level = levelFromXp(state.xp);
  const streak = computeStreak(state.history);
  const today = sessionsToday(state.history);
  const summary = useMemo(() => summarizeHistory(state.history), [state.history]);
  const recent = state.history.slice(-3).reverse();
  const goalPercent = Math.min(100, (today / Math.max(1, state.settings.dailyGoal)) * 100);
  const activeLang: Lang = lang;
  const unfinished = firstUnfinishedIndex(activeLang);
  const startIndex = unfinished < 0 ? 0 : unfinished;

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-[var(--shadow)] sm:p-8">
        <div className="pointer-events-none absolute -end-24 -top-24 h-72 w-72 rounded-full bg-accent/15 blur-3xl" />
        <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge tone="accent">
                <SparkIcon className="h-3.5 w-3.5" /> {t("appName")}
              </Badge>
              <Badge tone="neutral">
                {t("level")} {level.level} · {titleForLevel(level.level, lang)}
              </Badge>
            </div>
            <h1 className="max-w-xl text-3xl font-black leading-[1.3] tracking-tight text-ink sm:text-4xl">
              {lang === "fa" ? "تایپ ده‌انگشتی را" : "Learn to"} <span className="text-accent">{lang === "fa" ? "حرفه‌ای" : "touch type"}</span>{" "}
              {lang === "fa" ? "یاد بگیر." : "properly."}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-muted sm:text-base">
              {lang === "fa"
                ? "از جایگاه انگشت‌ها شروع کن، مرحله‌به‌مرحله جلو برو و سرعت و دقتت را با آمار زنده ببین. فارسی و انگلیسی، در یک مسیر روشن."
                : "Start from home-row basics, unlock stages one by one, and watch your speed and accuracy improve with live feedback."}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <Link
                href={`/lesson/${activeLang}/${startIndex}`}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-bold text-on-accent transition-colors hover:bg-accent-strong"
              >
                <PlayIcon className="h-4 w-4" />
                {state.history.length ? t("continue") : t("start")}
              </Link>
              <Link
                href="/practice"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface-2 px-4 text-sm font-semibold text-ink transition-colors hover:bg-surface-3"
              >
                <KeyboardIcon className="h-4 w-4" />
                {t("freePractice")}
              </Link>
              <Link
                href="/curriculum"
                className="inline-flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-muted transition-colors hover:text-ink"
              >
                <MapIcon className="h-4 w-4" />
                {t("curriculum")}
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
            <div className="rounded-2xl border border-line bg-surface-2 p-4">
              <div className="mb-3 flex items-center justify-between text-[10px] text-muted">
                <span className="flex gap-1.5">
                  <i className="h-2 w-2 rounded-full bg-err/70" />
                  <i className="h-2 w-2 rounded-full bg-warn/70" />
                  <i className="h-2 w-2 rounded-full bg-ok/70" />
                </span>
                <span>touch-typing.app</span>
              </div>
              <div className="rounded-xl border border-line bg-surface p-4">
                <div className="char-stream char-stream-demo" dir="ltr">
                  <span className="ch is-correct">the </span>
                  <span className="ch is-correct">quick </span>
                  <span className="ch is-correct">brown </span>
                  <span className="ch is-wrong">f</span>
                  <span className="ch is-current">o</span>
                  <span className="ch">x </span>
                  <span className="ch">jumps </span>
                  <span className="ch">over</span>
                </div>
                <div className="mt-4 flex gap-1">
                  {[
                    [3, 8, 0],
                    [7, 0, 0],
                    [6, 2, 0],
                    [5, 0, 3],
                    [8, 0, 0],
                    [4, 3, 0],
                    [7, 0, 1],
                  ].map(([a, b, c], index) => (
                    <div key={index} className="flex h-8 flex-1 flex-col gap-0.5">
                      <span className="rounded-sm bg-accent/70" style={{ flex: a }} />
                      <span className="rounded-sm bg-accent/35" style={{ flex: b || 0.2 }} />
                      <span className="rounded-sm bg-accent/20" style={{ flex: c || 0.2 }} />
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[
                  { label: "WPM", value: summary.bestWpm || 0 },
                  { label: t("accuracy"), value: `${summary.avgAccuracy || 100}%` },
                  { label: t("sessions"), value: state.history.length },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg border border-line bg-surface px-2 py-2">
                    <p className="text-[9px] text-faint">{item.label}</p>
                    <p className="text-sm font-bold text-ink">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-2 grid-cols-2 lg:grid-cols-4">
        <StatTile
          label={t("streak")}
          value={streak.streak}
          suffix={lang === "fa" ? "روز" : "days"}
          hint={streak.todayDone ? (lang === "fa" ? "امروز انجام شد" : "Done today") : lang === "fa" ? "امروز هنوز نه" : "Not yet today"}
        />
        <StatTile label={t("bestWpm")} value={summary.bestWpm} suffix="wpm" accent />
        <StatTile label={t("avgAcc")} value={`${summary.avgAccuracy}%`} />
        <StatTile label={t("totalTime")} value={formatDuration(summary.totalTimeMs)} />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <PathCard lang="fa" />
        <PathCard lang="en" />
      </div>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-ink">{t("recentSessions")}</h2>
            <Link href="/stats" className="text-[11px] font-semibold text-accent hover:underline">
              {t("stats")}
            </Link>
          </div>
          {recent.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-xs leading-6 text-muted">
              {t("noHistory")}
            </div>
          ) : (
            <div className="divide-y divide-line">
              {recent.map((session) => (
                <div key={`${session.ts}-${session.wpm}`} className="flex items-center gap-3 py-2.5">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-xs font-bold text-muted">
                    {session.lang === "fa" ? "فا" : "EN"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-ink">
                      {session.lessonId
                        ? getLessonsForLang(session.lang).find((lesson) => lesson.id === session.lessonId)?.title ||
                          session.lessonId
                        : MODE_LABEL[session.mode]?.[lang] || session.mode}
                    </p>
                    <p className="text-[10px] text-faint">
                      {new Date(session.ts).toLocaleDateString(lang === "fa" ? "fa-IR" : "en-US")} ·{" "}
                      {formatDuration(session.durationMs)}
                    </p>
                  </div>
                  <div className="text-end">
                    <p className="text-xs font-bold tabular-nums text-ink">{session.wpm} <span className="text-[9px] font-normal text-faint">wpm</span></p>
                    <p className="text-[10px] text-muted">{session.accuracy}%</p>
                  </div>
                  <Stars count={session.stars} className="text-[11px]" />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center gap-2">
              <FlameIcon className="h-5 w-5 text-warn" />
              <h2 className="text-sm font-bold text-ink">{t("dailyGoal")}</h2>
            </div>
            <p className="mt-1 text-xs text-muted">
              {today}/{state.settings.dailyGoal} {lang === "fa" ? "جلسه امروز" : "sessions today"}
            </p>
            <ProgressBar value={goalPercent} className="mt-3" />
          </div>
          <div className="mt-5 rounded-xl bg-surface-2 p-3">
            <p className="text-[11px] text-muted">
              {goalPercent >= 100
                ? lang === "fa"
                  ? "هدف امروز کامل شد. عالی بود!"
                  : "Daily goal complete. Great work!"
                : lang === "fa"
                  ? "کمی تمرین کوتاه هم کافی است."
                  : "A short session is enough to keep the streak."}
            </p>
            {!hydrated ? <div className="mt-2 h-2 w-24 animate-pulse rounded bg-surface-3" /> : null}
          </div>
        </Card>
      </section>
    </div>
  );
}
