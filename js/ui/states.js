/** 3D-styled state pages: 404 (page / lesson) and fatal error. */

import { state } from "../state.js";
import { t } from "../config.js";
import { navigate } from "../router.js";

const ICON_HOME = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg>`;
const ICON_RETRY = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 2.8-6.5"/><path d="M3 4.5V10h5.5"/></svg>`;

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** A CSS 3D keycap with a top face and four extruded sides. */
function keycap(label, { className = "", tone = "", rz = "", delay = "", style = "" } = {}) {
  const vars = [
    tone ? `--tone:${tone};` : "",
    rz ? `--rz:${rz};` : "",
    delay ? `--delay:${delay};` : "",
    style,
  ].join("");
  return `<span class="k3d ${className}"${vars ? ` style="${vars}"` : ""} aria-hidden="true">
    <span class="k3d__side k3d__side--back"></span>
    <span class="k3d__side k3d__side--left"></span>
    <span class="k3d__side k3d__side--right"></span>
    <span class="k3d__side k3d__side--front"></span>
    <span class="k3d__top">${esc(label)}</span>
  </span>`;
}

function cube() {
  return `<span class="st-cube" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>`;
}

function notFoundSceneHtml() {
  return `
    <div class="st-scene st-scene--404" aria-hidden="true">
      <span class="st-orbit-ring"></span>
      <span class="st-orbit-ring st-orbit-ring--b"></span>
      <div class="st-tilt">
        <div class="st-digits">
          <span class="st-digit">4</span>
          <span class="st-digit st-digit--mid">0</span>
          <span class="st-digit">4</span>
        </div>
        <span class="st-404-orb st-404-orb--a" style="--rz:12deg;--delay:-0.6s">${keycap("?")}</span>
        <span class="st-404-orb st-404-orb--b" style="--rz:-10deg;--delay:-2.2s">${keycap("T")}</span>
        <span class="st-404-orb st-404-orb--c" style="--rz:8deg;--delay:-3.4s">${keycap("Y")}</span>
      </div>
      <span class="st-floor-shadow"></span>
    </div>`;
}

function errorSceneHtml() {
  return `
    <div class="st-scene st-scene--error" aria-hidden="true">
      <div class="st-err-rings"><i></i><i></i></div>
      <div class="st-tilt">
        <div class="st-err-body">
          ${keycap("!", { className: "st-err-main", tone: "var(--err)" })}
          <span class="st-err-bit st-err-bit--a" style="--delay:-0.4s">${cube()}</span>
          <span class="st-err-bit st-err-bit--b" style="--delay:-1.8s">${cube()}</span>
          <span class="st-err-bit st-err-bit--c" style="--delay:-3s">${cube()}</span>
          <span class="st-err-bit st-err-bit--d" style="--delay:-2.3s">${cube()}</span>
        </div>
      </div>
      <span class="st-floor-shadow"></span>
    </div>`;
}

/** Pointer parallax: tilt the scene slightly toward the cursor. */
function bindTilt(root) {
  root.querySelectorAll(".st-scene").forEach((scene) => {
    scene.addEventListener("pointermove", (event) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      const rect = scene.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      scene.style.setProperty("--mx", (x * 2).toFixed(3));
      scene.style.setProperty("--my", (y * 2).toFixed(3));
    });
    scene.addEventListener("pointerleave", () => {
      scene.style.setProperty("--mx", "0");
      scene.style.setProperty("--my", "0");
    });
  });
}

export function renderNotFound(root, { kind = "page" } = {}) {
  const lang = state.lang;
  const L = (key) => t(lang, key);
  const isLesson = kind === "lesson";
  const primaryHref = isLesson ? "#/curriculum" : "#/home";
  const primaryLabel = isLesson ? L("curriculum") : L("goHome");
  const secondaryHref = isLesson ? "#/home" : "#/curriculum";
  const secondaryLabel = isLesson ? L("goHome") : L("curriculum");

  root.innerHTML = `
    <section class="st-page" aria-labelledby="st-title">
      <div class="st-card">
        <div class="st-visual">${notFoundSceneHtml()}</div>
        <div class="st-copy">
          <span class="st-eyebrow">${esc(L("notFoundEyebrow"))}</span>
          <h1 class="st-title" id="st-title">${esc(isLesson ? L("lessonNotFound") : L("pageNotFound"))}</h1>
          <p class="st-text">${esc(isLesson ? L("lessonNotFoundBody") : L("pageNotFoundBody"))}</p>
          <div class="st-actions">
            <a class="st-btn st-btn--primary" href="${primaryHref}">${ICON_HOME}<span>${esc(primaryLabel)}</span></a>
            <a class="st-btn st-btn--ghost" href="${secondaryHref}"><span>${esc(secondaryLabel)}</span></a>
          </div>
        </div>
      </div>
    </section>`;

  document.title = `${isLesson ? L("lessonNotFound") : L("pageNotFound")} · ${L("appName")}`;
  bindTilt(root);
}

function errorDetail(error) {
  if (!error) return "";
  if (typeof error === "string") return error.slice(0, 140);
  if (typeof error === "object") {
    if (typeof error.digest === "string" && error.digest) return `digest: ${error.digest}`.slice(0, 140);
    if (typeof error.message === "string" && error.message) return error.message.slice(0, 140);
  }
  return "";
}

export function renderError(root, { error, retry } = {}) {
  const lang = state.lang;
  const L = (key) => t(lang, key);
  const detail = errorDetail(error);

  root.innerHTML = `
    <section class="st-page" role="alert" aria-labelledby="st-title">
      <div class="st-card" data-tone="err">
        <div class="st-visual">${errorSceneHtml()}</div>
        <div class="st-copy">
          <span class="st-eyebrow">${esc(L("errorEyebrow"))}</span>
          <h1 class="st-title" id="st-title">${esc(L("errorTitle"))}</h1>
          <p class="st-text">${esc(L("errorBody"))}</p>
          ${detail ? `<div class="st-meta"><code dir="ltr">${esc(detail)}</code></div>` : ""}
          <div class="st-actions">
            <button type="button" class="st-btn st-btn--primary" data-st-retry>${ICON_RETRY}<span>${esc(L("tryAgain"))}</span></button>
            <button type="button" class="st-btn st-btn--ghost" data-st-home>${ICON_HOME}<span>${esc(L("goHome"))}</span></button>
          </div>
        </div>
      </div>
    </section>`;

  document.title = `${L("errorTitle")} · ${L("appName")}`;
  bindTilt(root);

  root.querySelector("[data-st-retry]")?.addEventListener("click", () => {
    if (typeof retry === "function") retry();
    else window.location.reload();
  });
  root.querySelector("[data-st-home]")?.addEventListener("click", () => navigate("home"));
}
