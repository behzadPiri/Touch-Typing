"use client";

import {
  charToCode,
  FINGER_COLOR,
  fingerForChar,
  needsShift,
  PHYSICAL_ROWS,
} from "@/data/keyboard-layouts";
import type { Lang } from "@/lib/types";
import { cn } from "./ui";

export function VirtualKeyboard({
  lang,
  nextChar,
  showFinger = true,
  className,
}: {
  lang: Lang;
  nextChar: string | null;
  showFinger?: boolean;
  className?: string;
}) {
  const nextCode = nextChar ? charToCode(nextChar, lang) : null;
  const nextFinger = nextChar ? fingerForChar(nextChar, lang) : null;
  const shifted = nextChar ? needsShift(nextChar, lang) : false;

  return (
    <div className={cn("keyboard", className)} aria-hidden="true">
      {PHYSICAL_ROWS.map((row, rowIndex) => (
        <div className="kb-row" key={rowIndex}>
          {row.map((key) => {
            const isNext = nextCode === key.code;
            const label = key.labels[lang]?.[isNext && shifted ? 1 : 0] || key.labels.en[0];
            const sub = key.labels[lang]?.[1] || "";
            const showSub = sub && sub !== label && !key.space;
            const homeBump = key.code === "KeyF" || key.code === "KeyJ";

            return (
              <div
                key={key.code}
                className={cn(
                  "key",
                  key.wide && "is-wide",
                  key.space && "is-space",
                  isNext && "is-next",
                )}
              >
                {key.space ? (
                  <span className="text-[10px] text-faint">
                    {lang === "fa" ? "فاصله" : "space"}
                  </span>
                ) : (
                  <>
                    <span>{label}</span>
                    {showSub ? <span className="key-sub">{sub}</span> : null}
                    {homeBump ? (
                      <span className="absolute bottom-1 h-0.5 w-3 rounded-full bg-current opacity-30" />
                    ) : null}
                    {isNext && showFinger && nextFinger ? (
                      <span
                        className="key-finger-dot"
                        style={{ background: FINGER_COLOR[nextFinger] }}
                      />
                    ) : null}
                  </>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
