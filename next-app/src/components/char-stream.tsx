"use client";

import { useEffect, useMemo, useRef } from "react";
import type { CharStatus } from "@/lib/typing-engine";
import type { Lang } from "@/lib/types";
import { cn } from "./ui";

interface CharGroup {
  start: number;
  text: string;
  state: CharStatus;
  current: boolean;
  newline: boolean;
  space: boolean;
}

export function CharStream({
  chars,
  status,
  index,
  className,
  rtl,
  lang = "en",
}: {
  chars: string[];
  status: CharStatus[];
  index: number;
  className?: string;
  rtl?: boolean;
  lang?: Lang;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // Group neighbouring characters with the same state into one span. This
  // keeps Persian/Arabic letters connected (text shaping does not cross
  // element boundaries) while still allowing per-state colouring.
  const groups = useMemo(() => {
    const result: CharGroup[] = [];
    chars.forEach((char, charIndex) => {
      const state = status[charIndex] || "pending";
      const current = charIndex === index;
      const newline = char === "\n";
      const space = char === " ";
      const last = result[result.length - 1];
      if (
        last &&
        !current &&
        !last.current &&
        !newline &&
        !last.newline &&
        !space &&
        !last.space &&
        last.state === state
      ) {
        last.text += char;
        return;
      }
      result.push({ start: charIndex, text: char, state, current, newline, space });
    });
    return result;
  }, [chars, status, index]);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    const current = container.querySelector<HTMLElement>(`[data-ch-index="${index}"]`);
    if (!current) return;
    const top = current.offsetTop;
    const bottom = top + current.offsetHeight;
    if (top < container.scrollTop + 8) {
      container.scrollTop = Math.max(0, top - 16);
    } else if (bottom > container.scrollTop + container.clientHeight - 8) {
      container.scrollTop = bottom - container.clientHeight + 16;
    }
  }, [index]);

  return (
    <div
      ref={ref}
      className={cn("char-stream", className)}
      dir={rtl ? "rtl" : "ltr"}
      data-lang={lang}
      aria-live="off"
    >
      {groups.map((group) => (
        <span
          key={`${group.start}-${group.state}-${group.current ? "current" : "idle"}`}
          data-ch-index={group.start}
          className={cn(
            "ch",
            group.state === "correct" && "is-correct",
            group.state === "incorrect" && "is-wrong",
            group.current && !group.newline && "is-current",
            group.space && "is-space",
            group.newline && "is-nl",
          )}
        >
          {group.newline ? "↵" : group.text}
        </span>
      ))}
      {index >= chars.length && chars.length > 0 ? (
        <span className="ch is-correct ms-1">✓</span>
      ) : null}
    </div>
  );
}
