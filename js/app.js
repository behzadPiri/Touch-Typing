/** App entry — boot, route wiring, sidebar */

import { FA_LESSONS } from "../data/lessons/fa.js";
import { EN_LESSONS } from "../data/lessons/en.js";
import {
  state,
  applySettings,
  setLang,
  bindAudioUnlock,
} from "./state.js";
import { t, FONTS_FA, FONTS_EN } from "./config.js";
import { registerRoute, setRouteChangeHandler, setErrorHandler, setNotFoundHandler, startRouter, navigate, runRoute } from "./router.js";
import { renderHome } from "./ui/home.js";
import { renderCurriculum } from "./ui/curriculum.js";
import { renderPractice } from "./ui/practice.js";
import { renderSession, destroySession } from "./ui/session.js";
import { renderStats } from "./ui/stats.js";
import { renderSettings } from "./ui/settings.js";
import { renderNotFound, renderError } from "./ui/states.js";

window.__TTT_LESSONS__ = { fa: FA_LESSONS, en: EN_LESSONS };
window.__TTT_FONTS__ = { FONTS_FA, FONTS_EN };

const pageRoot = document.getElementById("page-root");
const navEl = document.getElementById("main-nav");
const BASE_TITLE = "مربی تایپ — Touch Typing Trainer";
const KNOWN_ROUTES = new Set(["home", "curriculum", "practice", "lesson", "practice-run", "stats", "settings"]);

function updateNav(route) {
  navEl.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.route === route);
  });
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.setLang === state.lang);
  });
  if (KNOWN_ROUTES.has(route)) document.title = BASE_TITLE;
}

function refreshSidebarLabels() {
  const lang = state.lang;
  const map = {
    home: t(lang, "home"),
    curriculum: t(lang, "curriculum"),
    practice: t(lang, "practice"),
    stats: t(lang, "stats"),
    settings: t(lang, "settings"),
  };
  navEl.querySelectorAll(".nav-item").forEach((btn) => {
    const label = btn.querySelector("span:last-child");
    if (label && map[btn.dataset.route]) label.textContent = map[btn.dataset.route];
  });
}

let renderingError = false;

function showFatalError(error, retry) {
  if (renderingError) return;
  renderingError = true;
  try {
    destroySession();
    updateNav("not-found");
    renderError(pageRoot, { error, retry });
  } catch (renderFailure) {
    console.error("[Touch Typing] failed to render error page", renderFailure);
  } finally {
    renderingError = false;
  }
}

function handleRouteError(error) {
  console.error("[Touch Typing]", error);
  showFatalError(error, () => runRoute());
}

function handleNotFound() {
  destroySession();
  updateNav("not-found");
  renderNotFound(pageRoot, { kind: "page" });
}

function isExtensionOrBenign(event) {
  const filename = event.filename || "";
  if (/^(chrome|moz|safari|safari-web|edge)-extension:/.test(filename)) return true;
  return /ResizeObserver loop/.test(event.message || "");
}

function isOwnScript(filename) {
  if (!filename) return true;
  if (filename.startsWith("file:") || filename.startsWith("blob:")) return true;
  return location.origin !== "null" && filename.startsWith(location.origin);
}

function bindGlobalErrorHandlers() {
  window.addEventListener("error", (event) => {
    if (isExtensionOrBenign(event)) return;
    if (!isOwnScript(event.filename || "")) return;
    const error = event.error instanceof Error ? event.error : new Error(event.message || "Unknown error");
    showFatalError(error, () => window.location.reload());
  });
  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    const error = reason instanceof Error ? reason : new Error(String(reason));
    showFatalError(error, () => window.location.reload());
  });
}

function dismissBootScreen() {
  const boot = document.getElementById("boot-screen");
  if (!boot) return;
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
  const minShow = reduce ? 100 : 700;
  const wait = Math.max(0, minShow - performance.now());
  window.setTimeout(() => {
    boot.classList.add("is-hiding");
    window.setTimeout(() => boot.remove(), reduce ? 0 : 500);
  }, wait);
}

function boot() {
  bindGlobalErrorHandlers();
  try {
    applySettings();
    refreshSidebarLabels();

    registerRoute("home", () => {
      destroySession();
      renderHome(pageRoot);
    });
    registerRoute("curriculum", () => {
      destroySession();
      renderCurriculum(pageRoot);
    });
    registerRoute("practice", () => {
      destroySession();
      renderPractice(pageRoot);
    });
    registerRoute("lesson", (params) => {
      renderSession(pageRoot, "lesson", params);
    });
    registerRoute("practice-run", (params) => {
      renderSession(pageRoot, "practice-run", params);
    });
    registerRoute("stats", () => {
      destroySession();
      renderStats(pageRoot);
    });
    registerRoute("settings", () => {
      destroySession();
      renderSettings(pageRoot);
    });

    setRouteChangeHandler((name) => {
      updateNav(name === "lesson" ? "curriculum" : name === "practice-run" ? "practice" : name);
    });
    setNotFoundHandler(handleNotFound);
    setErrorHandler(handleRouteError);

    navEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".nav-item");
      if (!btn) return;
      navigate(btn.dataset.route);
    });

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setLang(btn.dataset.setLang);
        refreshSidebarLabels();
        updateNav(state.route);
        // re-render current page
        const { name, params } = location.hash
          ? { name: location.hash.replace(/^#\/?/, "").split("/")[0], params: location.hash.replace(/^#\/?/, "").split("/").slice(1) }
          : { name: "home", params: [] };
        navigate(name || "home", params);
      });
    });

    bindAudioUnlock();
    startRouter();
  } catch (error) {
    console.error("[Touch Typing] boot failed", error);
    showFatalError(error, () => window.location.reload());
  } finally {
    dismissBootScreen();
  }
}

// Sidebar brand click → home
document.querySelector(".sidebar-brand")?.addEventListener("click", () => navigate("home"));

boot();
