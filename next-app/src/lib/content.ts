import { FA_SENTENCES, pickRandomFa } from "@/data/sentences/fa";
import { EN_SENTENCES, pickRandom } from "@/data/sentences/en";
import { CODE_SNIPPETS, QUOTES, pickRandomFrom } from "@/data/quotes";
import { pickProverbs } from "@/data/proverbs";
import type { Lang, Lesson } from "./types";

export const PRACTICE_SOURCES = [
  "sentences",
  "words",
  "random",
  "quotes",
  "proverbs",
  "code",
  "custom",
] as const;

export type PracticeSource = (typeof PRACTICE_SOURCES)[number];

export function isPersianText(text: string): boolean {
  if (!text) return false;
  const fa = (text.match(/[\u0600-\u06FF]/g) || []).length;
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  return fa > latin;
}

export function resolveContentLang(
  source: string,
  practiceLang: Lang,
  text: string,
): Lang {
  if (source === "code") return "en";
  if (source === "proverbs") return "fa";
  if (source === "custom" || source === "weak") {
    return isPersianText(text) ? "fa" : "en";
  }
  return practiceLang === "en" ? "en" : "fa";
}

export function resolveContentDir(
  source: string,
  practiceLang: Lang,
  text: string,
): "rtl" | "ltr" {
  return resolveContentLang(source, practiceLang, text) === "fa" ? "rtl" : "ltr";
}

export function buildLessonText(lesson: Lesson): string {
  if (lesson.type === "intro") {
    const chars = lesson.chars || "";
    return `${chars} ${chars} ${chars}`.trim();
  }

  if (lesson.type === "chars") {
    const chars = Array.from(lesson.chars || "");
    if (!chars.length) return "asdf";
    const groups: string[] = [];
    for (let group = 0; group < 8; group += 1) {
      const shuffled = [...chars].sort(() => Math.random() - 0.5);
      groups.push(shuffled.join(""));
    }
    return groups.join(" ");
  }

  if (lesson.type === "words") {
    const words = lesson.words || [];
    if (!words.length) return "hello world";
    const out: string[] = [];
    for (let index = 0; index < 12; index += 1) {
      out.push(words[Math.floor(Math.random() * words.length)]);
    }
    return out.join(" ");
  }

  if (lesson.type === "sentences") {
    const list = lesson.sentences || [];
    if (!list.length) return "Practice makes perfect.";
    return list[Math.floor(Math.random() * list.length)];
  }

  return lesson.chars || "asdf";
}

interface BuildPracticeTextInput {
  practiceLang: Lang;
  level: "easy" | "medium" | "hard" | string;
  source: string;
  length: "short" | "medium" | "long" | string;
  customText?: string;
  weakChars?: string;
}

export function buildPracticeText({
  practiceLang,
  level,
  source,
  length,
  customText,
  weakChars,
}: BuildPracticeTextInput): string {
  if (source === "weak") {
    const chars = Array.from(weakChars || "").filter((char) => char && char !== " ");
    if (chars.length) {
      const targetLength = length === "short" ? 40 : length === "long" ? 120 : 70;
      const groups: string[] = [];
      let built = 0;
      while (built < targetLength) {
        let group = "";
        for (let index = 0; index < 4; index += 1) {
          group += chars[Math.floor(Math.random() * chars.length)];
        }
        groups.push(group);
        built += group.length + 1;
      }
      return groups.join(" ");
    }
    source = "sentences";
  }

  if (source === "custom") {
    if (customText?.trim()) return customText.trim();
    source = "sentences";
  }

  if (source === "quotes") {
    const bank = QUOTES[practiceLang] || QUOTES.en;
    const count = length === "short" ? 1 : length === "long" ? 4 : 2;
    return pickRandomFrom(bank, count).join(" ");
  }

  if (source === "proverbs") {
    const count = length === "short" ? 1 : length === "long" ? 4 : 2;
    return pickProverbs(count).join(" ");
  }

  if (source === "code") {
    const bank = CODE_SNIPPETS.en;
    const count = length === "short" ? 2 : length === "long" ? 8 : 4;
    return pickRandomFrom(bank, count).join("\n");
  }

  const bank = practiceLang === "fa" ? FA_SENTENCES : EN_SENTENCES;
  const pick = practiceLang === "fa" ? pickRandomFa : pickRandom;

  if (source === "words") {
    const count = length === "short" ? 8 : length === "long" ? 24 : 12;
    return pick(bank.words, count).join(" ");
  }

  if (source === "random") {
    const pool =
      practiceLang === "fa"
        ? "ضصثقفغعهخحجچشسیبلاتنمکگظطزرذدپو"
        : "abcdefghijklmnopqrstuvwxyz";
    const count = length === "short" ? 40 : length === "long" ? 160 : 80;
    let out = "";
    for (let index = 0; index < count; index += 1) {
      out += pool[Math.floor(Math.random() * pool.length)];
    }
    return out;
  }

  const pool =
    (bank as Record<string, string[]>)[level] || bank.easy;
  const count = length === "short" ? 1 : length === "long" ? 6 : 3;
  return pick(pool, count).join(" ");
}
