export type Lang = "fa" | "en";

export type Theme = "dark" | "light" | "sand" | "sky" | "forest" | "indigo";

export type SessionMode = "lesson" | "normal" | "zen" | "boss";

export interface Lesson {
  id: string;
  title: string;
  desc: string;
  type: string;
  chars?: string;
  words?: string[];
  sentences?: string[];
  minWpm?: number;
  minAccuracy?: number;
  caseSensitive?: boolean;
}

export interface LessonScore {
  stars: number;
  wpm: number;
  accuracy: number;
  score: number;
  completedAt: number;
  passed: boolean;
}

export interface ProgressTrack {
  unlocked: number;
  scores: Record<string, LessonScore>;
}

export interface Progress {
  fa: ProgressTrack;
  en: ProgressTrack;
}

export interface KeyStat {
  hits: number;
  misses: number;
}

export type KeyStats = Record<string, KeyStat>;

export interface SessionRecord {
  ts: number;
  lang: Lang;
  mode: SessionMode;
  lessonId?: string | null;
  wpm: number;
  cpm: number;
  accuracy: number;
  score: number;
  stars: number;
  durationMs: number;
  totalErrors: number;
  correctedErrors: number;
  passed: boolean;
  maxCombo: number;
}

export interface Settings {
  theme: Theme;
  fontSize: "small" | "medium" | "large";
  soundEnabled: boolean;
  soundVolume: number;
  keySound: boolean;
  errorSound: boolean;
  completeSound: boolean;
  caseSensitive: boolean;
  practiceLength: "short" | "medium" | "long";
  practiceDuration: number;
  practiceSource: string;
  practiceLevel: "easy" | "medium" | "hard";
  showKeyboard: boolean;
  showFingerHint: boolean;
  showFingerIcon: boolean;
  showHandsDiagram: boolean;
  strictMode: boolean;
  dailyGoal: number;
  customText: string;
}

export interface UiState {
  lang: Lang;
}

export interface PersistedState {
  settings: Settings;
  progress: Progress;
  history: SessionRecord[];
  ui: UiState;
  keyStats: KeyStats;
  achievements: string[];
  xp: number;
}

export interface SessionResult {
  wpm: number;
  cpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  correctedErrors: number;
  totalErrors: number;
  durationMs: number;
  score: number;
  stars: number;
  passed: boolean;
  timedOut: boolean;
  completed: boolean;
  progress: number;
  lang: string;
  textLength: number;
  rejectedKeys: number;
  keyStats: KeyStats;
  errorChars: Array<{ ch: string; misses: number; hits: number }>;
  maxCombo: number;
}
