"use client";

import {
  FINGER,
  FINGER_COLOR,
  FINGER_LABELS,
  fingersForChar,
} from "@/data/keyboard-layouts";
import type { Lang } from "@/lib/types";
import { cn } from "./ui";

const LEFT = [
  { id: FINGER.L_PINKY, height: 34, width: 13 },
  { id: FINGER.L_RING, height: 48, width: 13 },
  { id: FINGER.L_MIDDLE, height: 54, width: 13 },
  { id: FINGER.L_INDEX, height: 50, width: 13 },
  { id: FINGER.L_THUMB, height: 28, width: 14 },
];

const RIGHT = [
  { id: FINGER.R_THUMB, height: 28, width: 14 },
  { id: FINGER.R_INDEX, height: 50, width: 13 },
  { id: FINGER.R_MIDDLE, height: 54, width: 13 },
  { id: FINGER.R_RING, height: 48, width: 13 },
  { id: FINGER.R_PINKY, height: 34, width: 13 },
];

function Finger({
  id,
  height,
  width,
  active,
  lang,
}: {
  id: string;
  height: number;
  width: number;
  active: boolean;
  lang: Lang;
}) {
  return (
    <span
      title={FINGER_LABELS[lang][id]}
      className={cn(
        "relative inline-block rounded-full border transition-all duration-150",
        active ? "border-transparent shadow-[0_0_0_3px_var(--next-key-glow)]" : "border-line",
      )}
      style={{
        width,
        height,
        background: active ? FINGER_COLOR[id] : "var(--surface-3)",
        opacity: active ? 1 : 0.66,
      }}
    >
      <span
        className="absolute inset-x-0 bottom-0.5 mx-auto h-1 w-1 rounded-full"
        style={{ background: FINGER_COLOR[id] }}
      />
    </span>
  );
}

export function HandsDiagram({
  lang,
  nextChar,
}: {
  lang: Lang;
  nextChar: string | null;
}) {
  const activeFingers = nextChar ? fingersForChar(nextChar, lang) : [];
  const activeLabel = activeFingers
    .map((finger) => FINGER_LABELS[lang][finger])
    .filter(Boolean)
    .join(" + ");

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-end justify-center gap-6" dir="ltr">
        {[
          { hand: "left", fingers: LEFT },
          { hand: "right", fingers: RIGHT },
        ].map(({ hand, fingers }) => (
          <div key={hand} className="flex flex-col items-center gap-1">
            <div className="flex items-end gap-1.5">
              {fingers.map((finger) => (
                <Finger
                  key={finger.id}
                  id={finger.id}
                  height={finger.height}
                  width={finger.width}
                  active={activeFingers.includes(finger.id)}
                  lang={lang}
                />
              ))}
            </div>
            <div className="h-3 w-[92px] rounded-b-[18px] rounded-t-md border border-line bg-surface-2" />
            <span className="text-[9px] text-faint">
              {hand === "left"
                ? lang === "fa"
                  ? "چپ"
                  : "Left"
                : lang === "fa"
                  ? "راست"
                  : "Right"}
            </span>
          </div>
        ))}
      </div>
      <p className="min-h-4 text-center text-[11px] font-medium leading-5 text-muted">
        {activeLabel || "\u00a0"}
      </p>
    </div>
  );
}
