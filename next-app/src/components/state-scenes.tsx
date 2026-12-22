"use client";

import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { useT } from "@/lib/store";

type LoadingVariant =
  | "app"
  | "curriculum"
  | "practice"
  | "session"
  | "stats"
  | "settings"
  | "lesson";

const LOADING_KEYS: Record<LoadingVariant, string> = {
  app: "loadingApp",
  curriculum: "loadingCurriculum",
  practice: "loadingPractice",
  session: "loadingSession",
  stats: "loadingStats",
  settings: "loadingSettings",
  lesson: "loadingLesson",
};

function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

function cssVars(vars: Record<string, string | number>): CSSProperties {
  return vars as CSSProperties;
}

const HOME_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9.5V21h14V9.5" />
    <path d="M9.5 21v-6h5v6" />
  </svg>
);

const RETRY_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12a9 9 0 1 0 2.8-6.5" />
    <path d="M3 4.5V10h5.5" />
  </svg>
);

/* ---------- 3D primitives ---------- */

function Keycap({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span className={cx("k3d", className)} style={style} aria-hidden="true">
      <span className="k3d__side k3d__side--back" />
      <span className="k3d__side k3d__side--left" />
      <span className="k3d__side k3d__side--right" />
      <span className="k3d__side k3d__side--front" />
      <span className="k3d__top">{children}</span>
    </span>
  );
}

function Cube() {
  return (
    <span className="st-cube" aria-hidden="true">
      <i /><i /><i /><i /><i /><i />
    </span>
  );
}

function tiltMove(event: ReactPointerEvent<HTMLDivElement>) {
  if (event.pointerType !== "mouse") return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  el.style.setProperty("--mx", (x * 2).toFixed(3));
  el.style.setProperty("--my", (y * 2).toFixed(3));
}

function tiltLeave(event: ReactPointerEvent<HTMLDivElement>) {
  event.currentTarget.style.setProperty("--mx", "0");
  event.currentTarget.style.setProperty("--my", "0");
}

/* ---------- scenes ---------- */

const LOAD_ROWS = ["TOUCH", "TYPES"];

function LoadingScene() {
  return (
    <div className="st-scene st-scene--loading" aria-hidden="true">
      <span className="st-orbit-ring st-load-ring" />
      <div className="st-load-board">
        <span className="st-load-plate" />
        <div className="st-load-rows">
          {LOAD_ROWS.map((word, row) => (
            <div key={word} className={cx("st-load-row", row > 0 && "st-load-row--b")}>
              {Array.from(word).map((letter, col) => (
                <Keycap
                  key={`${row}-${col}`}
                  className="st-load-key"
                  style={cssVars({ "--i": row * 5 + col })}
                >
                  {letter}
                </Keycap>
              ))}
            </div>
          ))}
        </div>
      </div>
      <span className="st-floor-shadow" />
    </div>
  );
}

function NotFoundScene() {
  return (
    <div
      className="st-scene st-scene--404"
      aria-hidden="true"
      onPointerMove={tiltMove}
      onPointerLeave={tiltLeave}
    >
      <span className="st-orbit-ring" />
      <span className="st-orbit-ring st-orbit-ring--b" />
      <div className="st-tilt">
        <div className="st-digits">
          <span className="st-digit">4</span>
          <span className="st-digit st-digit--mid">0</span>
          <span className="st-digit">4</span>
        </div>
        <span className="st-404-orb st-404-orb--a" style={cssVars({ "--rz": "12deg", "--delay": "-0.6s" })}>
          <Keycap>?</Keycap>
        </span>
        <span className="st-404-orb st-404-orb--b" style={cssVars({ "--rz": "-10deg", "--delay": "-2.2s" })}>
          <Keycap>T</Keycap>
        </span>
        <span className="st-404-orb st-404-orb--c" style={cssVars({ "--rz": "8deg", "--delay": "-3.4s" })}>
          <Keycap>Y</Keycap>
        </span>
      </div>
      <span className="st-floor-shadow" />
    </div>
  );
}

function ErrorScene() {
  return (
    <div
      className="st-scene st-scene--error"
      aria-hidden="true"
      onPointerMove={tiltMove}
      onPointerLeave={tiltLeave}
    >
      <div className="st-err-rings">
        <i />
        <i />
      </div>
      <div className="st-tilt">
        <div className="st-err-body">
          <Keycap className="st-err-main" style={cssVars({ "--tone": "var(--err)" })}>
            !
          </Keycap>
          <span className="st-err-bit st-err-bit--a" style={cssVars({ "--delay": "-0.4s" })}>
            <Cube />
          </span>
          <span className="st-err-bit st-err-bit--b" style={cssVars({ "--delay": "-1.8s" })}>
            <Cube />
          </span>
          <span className="st-err-bit st-err-bit--c" style={cssVars({ "--delay": "-3s" })}>
            <Cube />
          </span>
          <span className="st-err-bit st-err-bit--d" style={cssVars({ "--delay": "-2.3s" })}>
            <Cube />
          </span>
        </div>
      </div>
      <span className="st-floor-shadow" />
    </div>
  );
}

/* ---------- composed states ---------- */

function LoadingScreen({
  eyebrow,
  title,
  hint,
  compact,
}: {
  eyebrow: string;
  title: string;
  hint: string;
  compact?: boolean;
}) {
  return (
    <section className={cx("st-page", compact && "st-page--compact")} role="status" aria-live="polite">
      <div className="st-card st-card--center">
        <div className="st-visual">
          <LoadingScene />
        </div>
        <div className="st-copy">
          <span className="st-eyebrow">{eyebrow}</span>
          <h1 className="st-title">
            <span>{title}</span>
            <span className="st-dots" aria-hidden="true">
              <i /><i /><i />
            </span>
          </h1>
          <p className="st-text">{hint}</p>
          <div className="st-progress" role="progressbar" aria-label={title}>
            <i />
          </div>
        </div>
      </div>
    </section>
  );
}

export function AppLoading({
  variant = "app",
  compact = false,
}: {
  variant?: LoadingVariant;
  compact?: boolean;
}) {
  const t = useT();
  return (
    <LoadingScreen
      eyebrow={t("loading")}
      title={t(LOADING_KEYS[variant])}
      hint={t("loadingHint")}
      compact={compact}
    />
  );
}

export function AppNotFound({ kind = "page" }: { kind?: "page" | "lesson" }) {
  const t = useT();
  const isLesson = kind === "lesson";
  const primaryHref = isLesson ? "/curriculum" : "/";
  const primaryLabel = isLesson ? t("curriculum") : t("goHome");
  const secondaryHref = isLesson ? "/" : "/curriculum";
  const secondaryLabel = isLesson ? t("goHome") : t("curriculum");

  return (
    <section className="st-page" aria-labelledby="st-title">
      <div className="st-card">
        <div className="st-visual">
          <NotFoundScene />
        </div>
        <div className="st-copy">
          <span className="st-eyebrow">{t("notFoundEyebrow")}</span>
          <h1 className="st-title" id="st-title">
            {isLesson ? t("lessonNotFound") : t("pageNotFound")}
          </h1>
          <p className="st-text">{isLesson ? t("lessonNotFoundBody") : t("pageNotFoundBody")}</p>
          <div className="st-actions">
            <a className="st-btn st-btn--primary" href={primaryHref}>
              {HOME_ICON}
              <span>{primaryLabel}</span>
            </a>
            <a className="st-btn st-btn--ghost" href={secondaryHref}>
              <span>{secondaryLabel}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export interface StateErrorProps {
  eyebrow: string;
  title: string;
  body: string;
  detail?: string;
  retryLabel: string;
  homeLabel: string;
  homeHref?: string;
  onRetry: () => void;
}

export function errorDetail(error: unknown): string | undefined {
  if (!error) return undefined;
  if (typeof error === "string") return error.slice(0, 140);
  if (typeof error === "object") {
    const value = error as { digest?: unknown; message?: unknown };
    if (typeof value.digest === "string" && value.digest) return `digest: ${value.digest}`.slice(0, 140);
    if (typeof value.message === "string" && value.message) return value.message.slice(0, 140);
  }
  return undefined;
}

export function StateError({
  eyebrow,
  title,
  body,
  detail,
  retryLabel,
  homeLabel,
  homeHref = "/",
  onRetry,
}: StateErrorProps) {
  return (
    <section className="st-page" role="alert" aria-labelledby="st-title">
      <div className="st-card" data-tone="err">
        <div className="st-visual">
          <ErrorScene />
        </div>
        <div className="st-copy">
          <span className="st-eyebrow">{eyebrow}</span>
          <h1 className="st-title" id="st-title">
            {title}
          </h1>
          <p className="st-text">{body}</p>
          {detail ? (
            <div className="st-meta">
              <code dir="ltr">{detail}</code>
            </div>
          ) : null}
          <div className="st-actions">
            <button type="button" className="st-btn st-btn--primary" onClick={onRetry}>
              {RETRY_ICON}
              <span>{retryLabel}</span>
            </button>
            <a className="st-btn st-btn--ghost" href={homeHref}>
              {HOME_ICON}
              <span>{homeLabel}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function AppError({ error, onRetry }: { error?: unknown; onRetry: () => void }) {
  const t = useT();
  return (
    <StateError
      eyebrow={t("errorEyebrow")}
      title={t("errorTitle")}
      body={t("errorBody")}
      detail={errorDetail(error)}
      retryLabel={t("tryAgain")}
      homeLabel={t("goHome")}
      homeHref="/"
      onRetry={onRetry}
    />
  );
}
