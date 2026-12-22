# Touch Typing — Next.js app

A Next.js + React + Tailwind CSS rebuild of the Touch Typing trainer. The original vanilla JavaScript app at the repository root is left untouched; this directory is the new app.

## Stack

- Next.js `16.5.1` (App Router, Turbopack)
- React `19.3.1`
- Tailwind CSS `4.3.5` (`@tailwindcss/turbopack`)
- TypeScript
- Vazirmatn + Inter via `next/font/google`

## Run locally

```bash
cd next-app
npm install
npm run dev
```

Open `http://localhost:3000`.

Production checks:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Dashboard: path progress, streak, recent sessions, daily goal |
| `/curriculum` | Persian/English stage path with unlock rules and stars |
| `/practice` | Free practice setup: source, level, length, mode, custom text |
| `/practice/session` | Free practice typing session (`?lang=&source=&level=&length=&mode=&duration=`) |
| `/lesson/[lang]/[index]` | Curriculum lesson session (prerendered for all stages) |
| `/stats` | Charts, weak keys, error patterns, achievements, history |
| `/settings` | Themes, fonts, sound, visual guides, strict mode, backup/restore, reset |

## Architecture

- `src/data/` — typed lessons, sentences, proverbs, quotes and physical keyboard layouts.
- `src/lib/` — pure logic: scoring, text normalization, streaks, achievements, XP, error patterns, Web Audio, i18n, content selection, storage and the typing engine.
- `src/lib/store.tsx` — React context, localStorage hydration/persistence, session recording, XP/progress/achievement updates.
- `src/lib/typing-engine.ts` — framework-independent typing engine. It tracks status per character, strict-mode rejects, backspace, combos, timers and completion without rebuilding the DOM every frame.
- `src/components/` — app shell, keyboard, hands diagram, char stream, charts, session/result UI and shared primitives.
- `src/app/` — route pages, layouts, global theme tokens and styles.

## Behaviour notes

- All progress is stored locally under `ttt.*` keys in `localStorage`; no backend is required.
- Six themes: dark, light, sand, sky, forest, indigo.
- UI direction switches between Persian RTL and English LTR; code and English practice content stays LTR.
- Persian text is rendered in state-based runs so Arabic/Persian letter joining is preserved while still highlighting the current character.
- Curriculum lessons unlock sequentially after meeting their WPM/accuracy targets.
- Results update XP, stage scores, key statistics, achievements and history, then persist immediately.
- Backup export/import covers settings, progress, history, key stats, achievements and XP.

## Scope

This phase covers the scaffold, all main pages, the typing engine and localStorage persistence. Accounts, a server/database, multiplayer/leaderboards and native mobile keyboard capture are intentionally outside this phase. Sessions currently require a physical keyboard.
