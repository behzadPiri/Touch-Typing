"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PlayIcon } from "@/components/icons";
import { Badge, Button, Card, PageHeader, Segmented } from "@/components/ui";
import { buildPracticeText } from "@/lib/content";
import { normalizeTypingText } from "@/lib/normalize-text";
import { weakKeys } from "@/lib/streak";
import { useApp, useT } from "@/lib/store";
import type { Lang } from "@/lib/types";

const SOURCES = [
  { id: "sentences", icon: "✍", labelFa: "جملات", labelEn: "Sentences" },
  { id: "words", icon: "Aa", labelFa: "کلمات", labelEn: "Words" },
  { id: "random", icon: "⌁", labelFa: "حروف تصادفی", labelEn: "Random" },
  { id: "quotes", icon: "❝", labelFa: "نقل‌قول", labelEn: "Quotes" },
  { id: "proverbs", icon: "☘", labelFa: "ضرب‌المثل", labelEn: "Proverbs" },
  { id: "code", icon: "</>", labelFa: "کد", labelEn: "Code" },
  { id: "weak", icon: "◎", labelFa: "کلیدهای ضعیف", labelEn: "Weak keys" },
  { id: "custom", icon: "✎", labelFa: "متن دلخواه", labelEn: "Custom" },
];

const MODES = [
  {
    id: "normal",
    titleKey: "normalMode",
    descKey: "normalDesc",
    icon: "⌨",
  },
  {
    id: "zen",
    titleKey: "zenMode",
    descKey: "zenDesc",
    icon: "◌",
  },
  {
    id: "boss",
    titleKey: "bossMode",
    descKey: "bossDesc",
    icon: "⏱",
  },
];

export default function PracticePage() {
  const router = useRouter();
  const { state, settings, updateSettings, lang, setLang, hydrated } = useApp();
  const t = useT();
  const [mode, setMode] = useState<"normal" | "zen" | "boss">("normal");
  const customText = settings.customText;

  const [customError, setCustomError] = useState(false);

  const source = settings.practiceSource;
  const level = settings.practiceLevel;
  const length = settings.practiceLength;
  const duration = settings.practiceDuration;
  const weakChars = weakKeys(state.keyStats, 20, 2)
    .map((item) => item.ch)
    .join("");
  const availableSources = SOURCES.filter((item) => item.id !== "weak" || weakChars.length > 0);

  const preview = useMemo(() => {
    if (!hydrated) return "";
    return normalizeTypingText(
      buildPracticeText({
        practiceLang: lang,
        level,
        source,
        length,
        customText,
        weakChars,
      }),
    ).slice(0, 280);
  }, [hydrated, lang, level, source, length, customText, weakChars]);

  const start = () => {
    if (source === "custom" && customText.trim().length < 8) {
      setCustomError(true);
      return;
    }
    setCustomError(false);
    updateSettings({ practiceSource: source, practiceLength: length, practiceLevel: level, practiceDuration: duration });
    const params = new URLSearchParams({
      lang,
      source,
      level,
      length,
      mode,
      duration: String(duration),
    });
    router.push(`/practice/session?${params.toString()}`);
  };

  return (
    <div>
      <PageHeader
        eyebrow={t("practice")}
        title={lang === "fa" ? "تمرین آزاد، به سبک خودت" : "Practice on your own terms"}
        subtitle={
          lang === "fa"
            ? "نوع متن، زبان و حالت تمرین را انتخاب کن. تنظیمات برای جلسه بعد ذخیره می‌شود."
            : "Choose content, language and session style. Your choices are saved for next time."
        }
        actions={
          <Segmented
            ariaLabel={t("language")}
            value={lang}
            onChange={(value) => {
              const nextLang = value as Lang;
              if (nextLang !== lang) setLang(nextLang);
            }}
            options={[
              { value: "fa", label: t("faTrack") },
              { value: "en", label: t("enTrack") },
            ]}
          />
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
        <div className="space-y-4">
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-ink">{t("typeSource")}</h2>
              <Badge tone="neutral">{lang === "fa" ? "فارسی" : "English"}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {availableSources.map((item) => {
                const active = source === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateSettings({ practiceSource: item.id })}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-start transition-colors ${
                      active
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-line bg-surface-2/50 text-muted hover:border-line-strong hover:text-ink"
                    }`}
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface text-xs font-bold">
                      {item.icon}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold">
                        {lang === "fa" ? item.labelFa : item.labelEn}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 rounded-lg bg-surface-2/60 px-3 py-2 text-[11px] leading-5 text-muted">
              {t(`sourceHint${source.charAt(0).toUpperCase()}${source.slice(1)}`)}
            </p>

            {source === "custom" ? (
              <div className="mt-4">
                <label htmlFor="custom-text" className="mb-1.5 block text-xs font-semibold text-ink">
                  {t("customText")}
                </label>
                <textarea
                  id="custom-text"
                  value={customText}
                  onChange={(event) => {
                    updateSettings({ customText: event.target.value });
                    setCustomError(false);
                  }}
                  rows={5}
                  dir="auto"
                  placeholder={lang === "fa" ? "متن خودت را اینجا بنویس…" : "Type or paste your own text…"}
                  className={`w-full resize-y rounded-xl border bg-surface-2 px-3 py-2.5 text-sm leading-7 text-ink outline-none placeholder:text-faint focus:border-accent ${
                    customError ? "border-err" : "border-line"
                  }`}
                />
                <div className="mt-1 flex justify-between text-[10px]">
                  <span className={customError ? "text-err" : "text-faint"}>
                    {customError
                      ? lang === "fa"
                        ? "حداقل ۸ کاراکتر وارد کن."
                        : "Enter at least 8 characters."
                      : lang === "fa"
                        ? "متن بین ۲۰ تا ۵۰۰ کاراکتر بهترین نتیجه را دارد."
                        : "20–500 characters works best."}
                  </span>
                  <span className="tabular-nums text-faint">{customText.length}</span>
                </div>
              </div>
            ) : null}
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 text-sm font-bold text-ink">{t("chooseMode")}</h2>
            <div className="grid gap-2 sm:grid-cols-3">
              {MODES.map((item) => {
                const active = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMode(item.id as typeof mode)}
                    className={`rounded-xl border p-3 text-start transition-colors ${
                      active
                        ? "border-accent bg-accent-soft"
                        : "border-line bg-surface-2/50 hover:border-line-strong"
                    }`}
                  >
                    <span className={`text-lg ${active ? "text-accent" : "text-muted"}`}>{item.icon}</span>
                    <p className="mt-1 text-xs font-bold text-ink">{t(item.titleKey)}</p>
                    <p className="mt-1 text-[10px] leading-4 text-muted">{t(item.descKey)}</p>
                  </button>
                );
              })}
            </div>

            {mode === "boss" ? (
              <div className="mt-4">
                <p className="mb-1.5 text-xs font-semibold text-ink">{t("duration")}</p>
                <Segmented
                  value={String(duration)}
                  onChange={(value) => updateSettings({ practiceDuration: Number(value) })}
                  options={[
                    { value: "30", label: "30s" },
                    { value: "60", label: "60s" },
                    { value: "120", label: "2m" },
                  ]}
                />
              </div>
            ) : null}
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-bold text-ink">{t("level")}</h2>
            <Segmented
              value={level}
              onChange={(value) => updateSettings({ practiceLevel: value as typeof level })}
              options={[
                { value: "easy", label: t("easy") },
                { value: "medium", label: t("medium") },
                { value: "hard", label: t("hard") },
              ]}
            />
            <h2 className="mb-3 mt-5 text-sm font-bold text-ink">{t("length")}</h2>
            <Segmented
              value={length}
              onChange={(value) => updateSettings({ practiceLength: value as typeof length })}
              options={[
                { value: "short", label: t("short") },
                { value: "medium", label: t("medium") },
                { value: "long", label: t("long") },
              ]}
            />
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-line px-4 py-2.5">
              <p className="text-[11px] font-semibold text-muted">{lang === "fa" ? "پیش‌نمایش" : "Preview"}</p>
            </div>
            <div className="p-4">
              <p
                className="line-clamp-6 min-h-24 text-sm leading-7 text-muted"
                dir={source === "code" ? "ltr" : lang === "fa" || source === "proverbs" ? "rtl" : "ltr"}
              >
                {preview || "…"}
              </p>
            </div>
          </Card>

          <Button size="lg" className="w-full" onClick={start}>
            <PlayIcon className="h-4 w-4" />
            {t("startPractice")}
          </Button>
          <p className="text-center text-[10px] leading-5 text-faint">
            {lang === "fa"
              ? "برای شروع تایپ، کلید اول را بزن. Esc برای خروج."
              : "Start typing to begin. Esc exits the session."}
          </p>
        </div>
      </div>
    </div>
  );
}
