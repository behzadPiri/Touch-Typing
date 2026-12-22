import { DEFAULT_SETTINGS, STORAGE_KEYS } from "./i18n";
import type {
  KeyStats,
  PersistedState,
  Progress,
  SessionRecord,
  Settings,
  UiState,
} from "./types";

export const DEFAULT_PROGRESS: Progress = {
  fa: { unlocked: 0, scores: {} },
  en: { unlocked: 0, scores: {} },
};

export const DEFAULT_UI: UiState = { lang: "fa" };

export const DEFAULT_STATE: PersistedState = {
  settings: DEFAULT_SETTINGS,
  progress: DEFAULT_PROGRESS,
  history: [],
  ui: DEFAULT_UI,
  keyStats: {},
  achievements: [],
  xp: 0,
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (raw == null || raw === "") return fallback;
  try {
    const value = JSON.parse(raw) as T | null;
    return value == null ? fallback : value;
  } catch {
    return fallback;
  }
}

export function loadPersistedState(): PersistedState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  try {
    const settings = {
      ...DEFAULT_SETTINGS,
      ...safeParse<Partial<Settings>>(localStorage.getItem(STORAGE_KEYS.settings), {}),
    };
    const progress = safeParse<Progress | null>(
      localStorage.getItem(STORAGE_KEYS.progress),
      null,
    );
    const history = safeParse<SessionRecord[]>(
      localStorage.getItem(STORAGE_KEYS.history),
      [],
    );
    const ui = {
      ...DEFAULT_UI,
      ...safeParse<Partial<UiState>>(localStorage.getItem(STORAGE_KEYS.ui), {}),
    };
    const keyStats = safeParse<KeyStats>(
      localStorage.getItem(STORAGE_KEYS.keyStats),
      {},
    );
    const achievements = safeParse<string[]>(
      localStorage.getItem(STORAGE_KEYS.achievements),
      [],
    );
    const xp = Number(localStorage.getItem(STORAGE_KEYS.xp) || 0);

    return {
      settings,
      progress: {
        fa: { ...DEFAULT_PROGRESS.fa, ...(progress?.fa || {}) },
        en: { ...DEFAULT_PROGRESS.en, ...(progress?.en || {}) },
      },
      history: Array.isArray(history) ? history : [],
      ui,
      keyStats: keyStats && typeof keyStats === "object" ? keyStats : {},
      achievements: Array.isArray(achievements) ? achievements : [],
      xp: Number.isFinite(xp) ? xp : 0,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function persistState(state: PersistedState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(state.settings));
    localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(state.progress));
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(state.history.slice(-200)));
    localStorage.setItem(STORAGE_KEYS.ui, JSON.stringify(state.ui));
    localStorage.setItem(STORAGE_KEYS.keyStats, JSON.stringify(state.keyStats));
    localStorage.setItem(STORAGE_KEYS.achievements, JSON.stringify(state.achievements));
    localStorage.setItem(STORAGE_KEYS.xp, String(state.xp));
  } catch {
    // Quota or private mode: keep the in-memory state usable.
  }
}

export function exportAllData(state: PersistedState) {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    ...state,
  };
}

export function importAllData(payload: unknown): PersistedState {
  if (!payload || typeof payload !== "object") throw new Error("invalid");
  const raw = payload as Partial<PersistedState> & { xp?: number };
  return {
    settings: { ...DEFAULT_SETTINGS, ...(raw.settings || {}) },
    progress: {
      fa: { ...DEFAULT_PROGRESS.fa, ...(raw.progress?.fa || {}) },
      en: { ...DEFAULT_PROGRESS.en, ...(raw.progress?.en || {}) },
    },
    history: Array.isArray(raw.history) ? raw.history : [],
    ui: { ...DEFAULT_UI, ...(raw.ui || {}) },
    keyStats: raw.keyStats && typeof raw.keyStats === "object" ? raw.keyStats : {},
    achievements: Array.isArray(raw.achievements) ? raw.achievements : [],
    xp: Number(raw.xp || 0),
  };
}

export function resetProgressState(state: PersistedState): PersistedState {
  return {
    ...state,
    progress: DEFAULT_PROGRESS,
    history: [],
    keyStats: {},
    achievements: [],
    xp: 0,
  };
}

export function resetEverythingState(): PersistedState {
  return {
    ...DEFAULT_STATE,
    settings: { ...DEFAULT_SETTINGS },
    progress: {
      fa: { unlocked: 0, scores: {} },
      en: { unlocked: 0, scores: {} },
    },
    history: [],
    keyStats: {},
    achievements: [],
    xp: 0,
  };
}
