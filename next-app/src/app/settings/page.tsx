"use client";

import { useRef, useState } from "react";
import { Badge, Button, Card, Modal, PageHeader, Segmented, Toggle } from "@/components/ui";
import { THEMES, THEME_LABELS } from "@/lib/i18n";
import { useApp, useT } from "@/lib/store";
import { levelFromXp, titleForLevel } from "@/lib/xp";
import type { Lang, Theme } from "@/lib/types";

const THEME_COLORS: Record<Theme, string[]> = {
  dark: ["#0b1220", "#141c2e", "#2dd4bf"],
  light: ["#eef2f7", "#ffffff", "#0d9488"],
  sand: ["#f7f1e8", "#fffdf9", "#c2783a"],
  sky: ["#e8f1f8", "#ffffff", "#1a7fb5"],
  forest: ["#0c1410", "#152019", "#4ade80"],
  indigo: ["#0e101a", "#171b2e", "#818cf8"],
};

export default function SettingsPage() {
  const {
    state,
    settings,
    updateSettings,
    lang,
    setLang,
    exportData,
    importData,
    resetProgress,
    resetAll,
  } = useApp();
  const t = useT();
  const level = levelFromXp(state.xp);
  const fileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState("");
  const [confirmAction, setConfirmAction] = useState<null | "progress" | "all">(null);

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3000);
  };

  const download = () => {
    const payload = exportData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `touch-typing-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    flash(t("saved"));
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      importData(JSON.parse(text));
      flash(lang === "fa" ? "داده‌ها وارد شد." : "Data imported.");
    } catch {
      flash(lang === "fa" ? "فایل معتبر نیست." : "Invalid backup file.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const applyReset = () => {
    if (confirmAction === "progress") resetProgress();
    if (confirmAction === "all") resetAll();
    setConfirmAction(null);
    flash(lang === "fa" ? "بازنشانی انجام شد." : "Reset complete.");
  };

  return (
    <div>
      <PageHeader
        eyebrow={t("settings")}
        title={lang === "fa" ? "تنظیمات تمرین" : "Practice settings"}
        subtitle={
          lang === "fa"
            ? "ظاهر، صدا، راهنماها و داده‌های محلی را مدیریت کن. همه‌چیز فقط روی همین دستگاه ذخیره می‌شود."
            : "Manage appearance, sound, guidance and local data. Everything stays on this device."
        }
        actions={
          <Badge tone="accent">
            {t("level")} {level.level} · {titleForLevel(level.level, lang)}
          </Badge>
        }
      />

      {notice ? (
        <div className="mb-4 rounded-xl border border-ok/30 bg-ok/10 px-4 py-2.5 text-xs font-medium text-ok">
          {notice}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-1 text-sm font-bold text-ink">{lang === "fa" ? "ظاهر" : "Appearance"}</h2>
          <p className="mb-4 text-[11px] text-muted">
            {lang === "fa" ? "تم و اندازه فونت را انتخاب کن." : "Pick a theme and reading size."}
          </p>

          <p className="mb-2 text-xs font-semibold text-muted">{t("theme")}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {THEMES.map((theme) => {
              const active = settings.theme === theme;
              const colors = THEME_COLORS[theme];
              return (
                <button
                  key={theme}
                  type="button"
                  onClick={() => updateSettings({ theme })}
                  aria-pressed={active}
                  className={`rounded-xl border p-2 text-start transition-colors ${
                    active ? "border-accent ring-1 ring-accent/40" : "border-line hover:border-line-strong"
                  }`}
                >
                  <span className="flex h-8 overflow-hidden rounded-md border border-black/10">
                    {colors.map((color) => (
                      <span key={color} className="flex-1" style={{ background: color }} />
                    ))}
                  </span>
                  <span className="mt-1.5 block text-[11px] font-semibold text-ink">
                    {THEME_LABELS[theme][lang]}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="mb-2 mt-5 text-xs font-semibold text-muted">{t("fontSize")}</p>
          <Segmented
            value={settings.fontSize}
            onChange={(value) =>
              updateSettings({ fontSize: value as "small" | "medium" | "large" })
            }
            options={[
              { value: "small", label: lang === "fa" ? "کوچک" : "Small" },
              { value: "medium", label: lang === "fa" ? "متوسط" : "Medium" },
              { value: "large", label: lang === "fa" ? "بزرگ" : "Large" },
            ]}
          />

          <p className="mb-2 mt-5 text-xs font-semibold text-muted">{t("language")}</p>
          <Segmented
            value={lang}
            onChange={(value) => setLang(value as Lang)}
            options={[
              { value: "fa", label: t("faTrack") },
              { value: "en", label: t("enTrack") },
            ]}
          />
        </Card>

        <Card className="p-5">
          <h2 className="mb-1 text-sm font-bold text-ink">{t("sound")}</h2>
          <p className="mb-2 text-[11px] text-muted">
            {lang === "fa" ? "صدای کلیدها با Web Audio ساخته می‌شود؛ فایل صوتی لازم نیست." : "Key sounds are synthesized with Web Audio; no audio files."}
          </p>
          <Toggle
            checked={settings.soundEnabled}
            onChange={(checked) => updateSettings({ soundEnabled: checked })}
            label={t("sound")}
            description={t("volume")}
          />
          <div className="mb-3 flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.soundVolume * 100)}
              onChange={(event) => updateSettings({ soundVolume: Number(event.target.value) / 100 })}
              className="h-1.5 w-full accent-[var(--accent)]"
              aria-label={t("volume")}
              disabled={!settings.soundEnabled}
            />
            <span className="w-10 text-end text-[10px] tabular-nums text-muted">
              {Math.round(settings.soundVolume * 100)}%
            </span>
          </div>
          <div className="divide-y divide-line border-t border-line">
            <Toggle
              checked={settings.keySound}
              onChange={(checked) => updateSettings({ keySound: checked })}
              label={lang === "fa" ? "صدای کلید درست" : "Correct key sound"}
            />
            <Toggle
              checked={settings.errorSound}
              onChange={(checked) => updateSettings({ errorSound: checked })}
              label={lang === "fa" ? "صدای خطا" : "Error sound"}
            />
            <Toggle
              checked={settings.completeSound}
              onChange={(checked) => updateSettings({ completeSound: checked })}
              label={lang === "fa" ? "صدای پایان جلسه" : "Session complete sound"}
            />
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-1 text-sm font-bold text-ink">{lang === "fa" ? "راهنما و سخت‌گیری" : "Guidance & strictness"}</h2>
          <p className="mb-2 text-[11px] text-muted">
            {lang === "fa" ? "کمک‌های بصری و رفتار موتور تایپ." : "Visual aids and typing engine behavior."}
          </p>
          <div className="divide-y divide-line">
            <Toggle
              checked={settings.showKeyboard}
              onChange={(checked) => updateSettings({ showKeyboard: checked })}
              label={t("showKeyboard")}
            />
            <Toggle
              checked={settings.showFingerHint}
              onChange={(checked) => updateSettings({ showFingerHint: checked })}
              label={t("fingerHint")}
            />
            <Toggle
              checked={settings.showFingerIcon}
              onChange={(checked) => updateSettings({ showFingerIcon: checked })}
              label={t("showFingerIcon")}
            />
            <Toggle
              checked={settings.showHandsDiagram}
              onChange={(checked) => updateSettings({ showHandsDiagram: checked })}
              label={lang === "fa" ? "نمایش دیاگرام دست‌ها" : "Show hands diagram"}
            />
            <Toggle
              checked={settings.strictMode}
              onChange={(checked) => updateSettings({ strictMode: checked })}
              label={t("strictMode")}
              description={
                lang === "fa"
                  ? "کلید اشتباه جلو نمی‌رود و باید اصلاح شود."
                  : "Wrong keys are rejected and must be corrected."
              }
            />
            <Toggle
              checked={settings.caseSensitive}
              onChange={(checked) => updateSettings({ caseSensitive: checked })}
              label={t("caseSensitive")}
            />
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-1 text-sm font-bold text-ink">{lang === "fa" ? "هدف روزانه" : "Daily goal"}</h2>
          <p className="mb-4 text-[11px] text-muted">
            {lang === "fa" ? "تعداد جلسه‌های روزانه برای حفظ استریک." : "Sessions per day to keep your streak."}
          </p>
          <Segmented
            value={String(settings.dailyGoal)}
            onChange={(value) => updateSettings({ dailyGoal: Number(value) })}
            options={[
              { value: "1", label: "1" },
              { value: "3", label: "3" },
              { value: "5", label: "5" },
              { value: "10", label: "10" },
            ]}
          />
          <div className="mt-5 rounded-xl border border-line bg-surface-2/60 p-3">
            <div className="flex items-center justify-between text-[11px] text-muted">
              <span>{t("sessions")}</span>
              <strong className="text-ink">{state.history.length}</strong>
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] text-muted">
              <span>XP</span>
              <strong className="text-ink">{state.xp}</strong>
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] text-muted">
              <span>{t("achievements")}</span>
              <strong className="text-ink">{state.achievements.length}</strong>
            </div>
          </div>
        </Card>
      </div>

      <Card className="mt-4 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-ink">{t("backup")}</h2>
            <p className="mt-1 text-[11px] leading-5 text-muted">
              {lang === "fa"
                ? "همه تنظیمات، پیشرفت، تاریخچه، آمار کلیدها، دستاوردها و XP را در یک فایل JSON بگیر یا برگردان."
                : "Export or restore settings, progress, history, key stats, achievements and XP as one JSON file."}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={download}>
              {t("exportJson")}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
              {t("importJson")}
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => void upload(event.target.files?.[0])}
            />
          </div>
        </div>
      </Card>

      <Card className="mt-4 border-err/25 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-err">{t("resetTitle")}</h2>
            <p className="mt-1 text-[11px] leading-5 text-muted">
              {t("resetBody")} {t("wipeBody")}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button variant="danger" size="sm" onClick={() => setConfirmAction("progress")}>
              {t("resetConfirm")}
            </Button>
            <Button variant="danger" size="sm" onClick={() => setConfirmAction("all")}>
              {t("wipeAll")}
            </Button>
          </div>
        </div>
      </Card>

      <Modal
        open={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        title={confirmAction === "all" ? t("wipeAll") : t("resetConfirm")}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setConfirmAction(null)}>
              {t("cancel")}
            </Button>
            <Button variant="danger" size="sm" onClick={applyReset}>
              {confirmAction === "all" ? t("wipeAll") : t("resetConfirm")}
            </Button>
          </>
        }
      >
        {confirmAction === "all" ? t("wipeBody") : t("resetBody")}
      </Modal>
    </div>
  );
}
