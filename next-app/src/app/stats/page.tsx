"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { Badge, Card, EmptyState, PageHeader, ProgressBar, Segmented, Stars, StatTile } from "@/components/ui";
import {
  ACHIEVEMENTS,
  achievementDesc,
  achievementLabel,
} from "@/lib/achievements";
import { analyzeErrorPatterns } from "@/lib/patterns";
import { formatDuration, summarizeHistory } from "@/lib/scoring";
import { computeStreak, sessionsToday, weakKeys } from "@/lib/streak";
import { useApp, useT } from "@/lib/store";
import { levelFromXp, titleForLevel } from "@/lib/xp";
import type { Lang } from "@/lib/types";

const EN_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const FA_DAYS = ["ی", "د", "س", "چ", "پ", "ج", "ش"];

// Charts are only needed on the stats route, so keep them out of the initial
// bundle and load them as separate chunks.
const LineChart = dynamic(() => import("@/components/charts").then((mod) => mod.LineChart), {
  ssr: false,
  loading: () => (
    <div className="h-[190px] animate-pulse rounded-xl border border-line bg-surface-2/60" />
  ),
});
const BarChart = dynamic(() => import("@/components/charts").then((mod) => mod.BarChart), {
  ssr: false,
  loading: () => <div className="h-[120px] animate-pulse rounded-xl bg-surface-2/60" />,
});

function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export default function StatsPage() {
  const { state, lang } = useApp();
  const t = useT();
  const [filter, setFilter] = useState<"all" | Lang>("all");

  const rows = useMemo(
    () => (filter === "all" ? state.history : state.history.filter((row) => row.lang === filter)),
    [state.history, filter],
  );
  const summary = useMemo(
    () => summarizeHistory(state.history, filter === "all" ? null : filter),
    [state.history, filter],
  );
  const streak = computeStreak(state.history);
  const today = sessionsToday(state.history);
  const level = levelFromXp(state.xp);
  const last = rows.slice(-20);
  const weak = weakKeys(state.keyStats, 14, 2);
  const patterns = analyzeErrorPatterns(state.keyStats, state.history).slice(0, 5);

  const weekly = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      return date;
    });
    return {
      counts: days.map(
        (date) => rows.filter((row) => dayKey(new Date(row.ts)) === dayKey(date)).length,
      ),
      labels: days.map((date) => (lang === "fa" ? FA_DAYS : EN_DAYS)[date.getDay()]),
    };
  }, [rows, lang]);

  const unlocked = new Set(state.achievements);
  const labels = last.map((row, index) =>
    index % 4 === 0 || index === last.length - 1
      ? new Date(row.ts).toLocaleDateString(lang === "fa" ? "fa-IR" : "en-US", {
          month: "2-digit",
          day: "2-digit",
        })
      : "",
  );

  return (
    <div>
      <PageHeader
        eyebrow={t("stats")}
        title={lang === "fa" ? "تصویر پیشرفت تو" : "Your progress, in one place"}
        subtitle={
          lang === "fa"
            ? "سرعت، دقت، روزهای فعال، کلیدهای ضعیف و دستاوردها؛ همه بر اساس جلسه‌های ذخیره‌شده."
            : "Speed, accuracy, active days, weak keys and achievements — based on your saved sessions."
        }
        actions={
          <Segmented
            ariaLabel={t("language")}
            value={filter}
            onChange={(value) => setFilter(value as "all" | Lang)}
            options={[
              { value: "all", label: lang === "fa" ? "همه" : "All" },
              { value: "fa", label: t("faTrack") },
              { value: "en", label: t("enTrack") },
            ]}
          />
        }
      />

      <div className="mb-4 grid gap-2 grid-cols-2 lg:grid-cols-4">
        <StatTile label={t("bestWpm")} value={summary.bestWpm} suffix="wpm" accent />
        <StatTile label={t("avgAcc")} value={`${summary.avgAccuracy}%`} />
        <StatTile label={t("sessions")} value={summary.sessions} hint={`${today} ${lang === "fa" ? "امروز" : "today"}`} />
        <StatTile label={t("totalTime")} value={formatDuration(summary.totalTimeMs)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
        <div className="space-y-4">
          <Card className="p-5">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-ink">{t("chartWpm")}</h2>
              <Badge tone="neutral">{lang === "fa" ? "۲۰ جلسه اخیر" : "Last 20"}</Badge>
            </div>
            <LineChart
              values={last.map((row) => row.wpm)}
              labels={labels}
              suffix=" wpm"
              color="var(--accent)"
              rtl={lang === "fa"}
              ariaLabel={t("chartWpm")}
            />
          </Card>

          <Card className="p-5">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-ink">{t("chartAcc")}</h2>
              <Badge tone="neutral">{lang === "fa" ? "درصد" : "%"}</Badge>
            </div>
            <LineChart
              values={last.map((row) => row.accuracy)}
              labels={labels}
              suffix="%"
              max={100}
              color="var(--ok)"
              rtl={lang === "fa"}
              ariaLabel={t("chartAcc")}
            />
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="p-5">
              <h2 className="mb-3 text-sm font-bold text-ink">{t("weekReport")}</h2>
              <BarChart values={weekly.counts} labels={weekly.labels} rtl={lang === "fa"} />
              <p className="mt-2 text-[10px] text-faint">
                {weekly.counts.reduce((sum, value) => sum + value, 0)}{" "}
                {lang === "fa" ? "جلسه در ۷ روز" : "sessions in 7 days"}
              </p>
            </Card>

            <Card className="p-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-ink">{t("dailyGoal")}</h2>
                <Badge tone={today >= state.settings.dailyGoal ? "ok" : "neutral"}>
                  {today}/{state.settings.dailyGoal}
                </Badge>
              </div>
              <ProgressBar
                value={Math.min(100, (today / Math.max(1, state.settings.dailyGoal)) * 100)}
                className="mt-4"
              />
              <div className="mt-4 flex items-center justify-between text-xs">
                <span className="text-muted">
                  {t("streak")}: <strong className="text-ink">{streak.streak}</strong>{" "}
                  {lang === "fa" ? "روز" : "days"}
                </span>
                <span className="text-muted">
                  {t("level")}: <strong className="text-ink">{level.level}</strong>
                </span>
              </div>
              <p className="mt-2 text-[11px] text-accent">{titleForLevel(level.level, lang)}</p>
            </Card>
          </div>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-ink">{t("recentSessions")}</h2>
              <span className="text-[10px] text-faint">{rows.length}</span>
            </div>
            {rows.length === 0 ? (
              <EmptyState
                title={t("noHistory")}
                action={
                  <Link
                    href="/practice"
                    className="inline-flex h-9 items-center rounded-lg bg-accent px-4 text-xs font-bold text-on-accent"
                  >
                    {t("startPractice")}
                  </Link>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-xs">
                  <thead>
                    <tr className="border-b border-line text-start text-[10px] text-faint">
                      <th className="py-2 text-start font-medium">{t("time")}</th>
                      <th className="py-2 text-start font-medium">{t("language")}</th>
                      <th className="py-2 text-start font-medium">{t("wpm")}</th>
                      <th className="py-2 text-start font-medium">{t("accuracy")}</th>
                      <th className="py-2 text-start font-medium">{t("stars")}</th>
                      <th className="py-2 text-start font-medium">{t("score")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows
                      .slice(-10)
                      .reverse()
                      .map((row) => (
                        <tr key={`${row.ts}-${row.wpm}`} className="border-b border-line/60 last:border-0">
                          <td className="py-2 tabular-nums text-muted">
                            {new Date(row.ts).toLocaleDateString(lang === "fa" ? "fa-IR" : "en-US")}{" "}
                            <span className="text-[10px] text-faint">{formatDuration(row.durationMs)}</span>
                          </td>
                          <td className="py-2">
                            <Badge tone="neutral">{row.lang === "fa" ? "فارسی" : "EN"}</Badge>
                          </td>
                          <td className="py-2 font-semibold tabular-nums text-ink">{row.wpm}</td>
                          <td className="py-2 tabular-nums text-muted">{row.accuracy}%</td>
                          <td className="py-2"><Stars count={row.stars} className="text-[10px]" /></td>
                          <td className="py-2 tabular-nums text-muted">{row.score}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-ink">{t("weakKeys")}</h2>
              {weak.length ? (
                <Link
                  href={`/practice/session?lang=${lang}&source=weak&level=easy&length=medium&mode=normal&duration=60`}
                  className="text-[10px] font-semibold text-accent hover:underline"
                >
                  {t("startPractice")}
                </Link>
              ) : null}
            </div>
            {weak.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line px-3 py-5 text-center text-[11px] leading-5 text-muted">
                {t("fewSessions")}
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {weak.map((item) => (
                  <span
                    key={item.ch}
                    className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-2 px-2 py-1 font-mono text-xs text-ink"
                    title={`${item.acc}%`}
                  >
                    {item.ch}
                    <span className="text-[9px] text-err">{item.acc}%</span>
                  </span>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="mb-2 text-sm font-bold text-ink">{t("errorPatterns")}</h2>
            {patterns.length === 0 ? (
              <p className="text-[11px] leading-5 text-muted">{t("fewSessions")}</p>
            ) : (
              <div className="space-y-2">
                {patterns.map((pattern) => (
                  <div key={pattern.id} className="rounded-lg border border-line bg-surface-2/50 p-2.5">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold text-ink">
                        {lang === "fa" ? pattern.fa : pattern.en}
                      </span>
                      <Badge
                        tone={pattern.severity === "high" ? "err" : pattern.severity === "medium" ? "warn" : "neutral"}
                      >
                        {pattern.severity}
                      </Badge>
                    </div>
                    {pattern.chars?.length ? (
                      <p className="font-mono text-[10px] text-muted">{pattern.chars.join(" · ")}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-ink">{t("achievements")}</h2>
              <Badge tone="accent">
                {unlocked.size}/{ACHIEVEMENTS.length}
              </Badge>
            </div>
            <div className="space-y-2">
              {ACHIEVEMENTS.map((achievement) => {
                const isUnlocked = unlocked.has(achievement.id);
                return (
                  <div
                    key={achievement.id}
                    className={`flex items-start gap-2.5 rounded-xl border p-2.5 ${
                      isUnlocked ? "border-accent/30 bg-accent-soft" : "border-line bg-surface-2/40 opacity-65"
                    }`}
                  >
                    <span className="text-lg">{achievement.icon}</span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-ink">
                        {achievementLabel(achievement, lang)}
                      </p>
                      <p className="text-[10px] leading-4 text-muted">
                        {achievementDesc(achievement, lang)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
