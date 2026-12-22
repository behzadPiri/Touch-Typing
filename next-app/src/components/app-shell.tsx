"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { computeStreak } from "@/lib/streak";
import { useApp, useT } from "@/lib/store";
import type { Lang } from "@/lib/types";
import { levelFromXp, titleForLevel } from "@/lib/xp";
import {
  ChartIcon,
  FlameIcon,
  HomeIcon,
  KeyboardIcon,
  MapIcon,
  SettingsIcon,
} from "./icons";
import { cn, ProgressBar } from "./ui";

const NAV = [
  { href: "/", key: "home", icon: HomeIcon },
  { href: "/curriculum", key: "curriculum", icon: MapIcon },
  { href: "/practice", key: "practice", icon: KeyboardIcon },
  { href: "/stats", key: "stats", icon: ChartIcon },
  { href: "/settings", key: "settings", icon: SettingsIcon },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/curriculum") return pathname.startsWith("/curriculum") || pathname.startsWith("/lesson");
  return pathname.startsWith(href);
}

function Brand({ lang }: { lang: Lang }) {
  return (
    <Link href="/" className="flex items-center gap-3">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/10 text-accent shadow-sm">
        ⌨
      </span>
      <span>
        <span className="block text-sm font-bold leading-5 text-ink">Touch Typing</span>
        <span className="block text-[10px] leading-4 text-faint">
          {lang === "fa" ? "آموزش تایپ · نسخه Next.js" : "trainer · Next.js build"}
        </span>
      </span>
    </Link>
  );
}

function LangSwitch({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useApp();
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-lg border border-line bg-surface-2 p-0.5",
        compact ? "text-[11px]" : "text-xs",
      )}
      role="group"
      aria-label={lang === "fa" ? "انتخاب زبان" : "Language"}
    >
      {(["fa", "en"] as const).map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={cn(
            "rounded-md px-2.5 py-1 font-semibold transition-colors",
            lang === code ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink",
          )}
        >
          {code === "fa" ? "فا" : "EN"}
        </button>
      ))}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { state } = useApp();
  const t = useT();
  const level = levelFromXp(state.xp);
  const streak = computeStreak(state.history);
  const lang = state.ui.lang;

  return (
    <div className="min-h-dvh bg-bg">
      <aside
        className="fixed inset-y-0 start-0 z-30 hidden w-[248px] flex-col border-e border-line bg-surface/80 px-4 py-5 backdrop-blur-xl md:flex flex-shrink-0"
      >
        <Brand lang={lang} />

        <nav className="mt-8 flex flex-1 flex-col gap-2" aria-label={lang === "fa" ? "منوی اصلی" : "Main navigation"}>
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-muted hover:bg-surface-2 hover:text-ink",
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{t(item.key)}</span>
                {active ? <span className="ms-auto h-1.5 w-1.5 rounded-full bg-accent" /> : null}
              </Link>
            );
          })}
        </nav>

        <div className="rounded-xl border border-line bg-surface-2/70 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-muted">
              {t("level")} {level.level}
            </span>
            <span className="text-[10px] text-faint">
              {level.intoLevel}/{level.nextNeed} XP
            </span>
          </div>
          <ProgressBar value={level.progress * 100} className="h-1.5" />
          <p className="mt-2 text-xs font-semibold text-ink">{titleForLevel(level.level, state.ui.lang)}</p>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 px-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
            <FlameIcon className="h-4 w-4 text-warn" />
            {streak.streak} {t("streak")}
          </span>
          <LangSwitch compact />
        </div>
      </aside>

      <div className="md:ps-[248px]">
        <header
          className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-line bg-bg/85 px-4 py-3 backdrop-blur-xl md:hidden"
        >
          <Brand lang={lang} />
          <LangSwitch compact />
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-6 sm:px-6 md:pb-12 md:pt-8">
          {children}
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-2 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1 backdrop-blur-xl md:hidden"
        aria-label={lang === "fa" ? "منوی موبایل" : "Mobile navigation"}
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-around">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-lg px-1 py-2 text-[10px] font-medium",
                  active ? "text-accent" : "text-muted",
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="max-w-full truncate">{t(item.key)}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}