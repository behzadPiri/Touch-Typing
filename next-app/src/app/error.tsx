"use client";

import { useEffect } from "react";
import { AppError } from "@/components/state-scenes";

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <AppError error={error} onRetry={() => retry()} />;
}
