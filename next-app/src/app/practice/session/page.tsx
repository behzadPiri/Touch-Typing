"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SessionView } from "@/components/session-view";
import { AppLoading } from "@/components/state-scenes";
import type { Lang } from "@/lib/types";

function PracticeSession() {
  const search = useSearchParams();
  const langParam = search.get("lang");
  const lang: Lang = langParam === "en" ? "en" : "fa";
  const source = search.get("source") || "sentences";
  const level = search.get("level") || "easy";
  const length = search.get("length") || "medium";
  const modeParam = search.get("mode");
  const sessionMode = modeParam === "zen" || modeParam === "boss" ? modeParam : "normal";
  const duration = Number(search.get("duration") || 60);

  return (
    <SessionView
      mode="practice"
      lang={lang}
      source={source}
      level={level}
      length={length}
      sessionMode={sessionMode}
      duration={Number.isFinite(duration) ? duration : 60}
    />
  );
}

export default function PracticeSessionPage() {
  return (
    <Suspense fallback={<AppLoading variant="session" compact />}>
      <PracticeSession />
    </Suspense>
  );
}
