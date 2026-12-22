import { notFound } from "next/navigation";
import { SessionView } from "@/components/session-view";
import { EN_LESSONS } from "@/data/lessons/en";
import { FA_LESSONS } from "@/data/lessons/fa";
import type { Lang } from "@/lib/types";

export function generateStaticParams() {
  return [
    ...FA_LESSONS.map((_, index) => ({ lang: "fa", index: String(index) })),
    ...EN_LESSONS.map((_, index) => ({ lang: "en", index: String(index) })),
  ];
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ lang: string; index: string }>;
}) {
  const { lang, index } = await params;
  if (lang !== "fa" && lang !== "en") notFound();
  const lessonIndex = Number(index);
  const lessonCount = (lang === "fa" ? FA_LESSONS : EN_LESSONS).length;
  if (!Number.isInteger(lessonIndex) || lessonIndex < 0 || lessonIndex >= lessonCount) {
    notFound();
  }

  return <SessionView mode="lesson" lang={lang as Lang} lessonIndex={lessonIndex} />;
}
