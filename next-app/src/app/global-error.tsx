"use client";

import { useEffect, useState } from "react";
import { StateError, errorDetail } from "@/components/state-scenes";
import { t } from "@/lib/i18n";
import "./globals.css";
import "./states.css";

const THEMES = new Set(["dark", "light", "sand", "sky", "forest", "indigo"]);

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const [lang, setLang] = useState<"fa" | "en">("fa");
  const [theme, setTheme] = useState("dark");

  useEffect(() => {
    console.error(error);
    try {
      const settings = JSON.parse(localStorage.getItem("ttt.settings.v1") || "{}") || {};
      const ui = JSON.parse(localStorage.getItem("ttt.ui.v1") || "{}") || {};
      /* eslint-disable react-hooks/set-state-in-effect */
      if (ui.lang === "en" || ui.lang === "fa") setLang(ui.lang);
      if (typeof settings.theme === "string" && THEMES.has(settings.theme)) {
        setTheme(settings.theme);
      }
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {
      /* storage unavailable — keep the defaults */
    }
  }, [error]);

  return (
    <html
      lang={lang}
      dir={lang === "fa" ? "rtl" : "ltr"}
      data-theme={theme}
      suppressHydrationWarning
    >
      <body>
        <title>{`${t(lang, "errorTitle")} · Touch Typing`}</title>
        <main className="st-global">
          <StateError
            eyebrow={t(lang, "errorEyebrow")}
            title={t(lang, "errorTitle")}
            body={t(lang, "errorBody")}
            detail={errorDetail(error)}
            retryLabel={t(lang, "tryAgain")}
            homeLabel={t(lang, "goHome")}
            homeHref="/"
            onRetry={() => retry()}
          />
        </main>
      </body>
    </html>
  );
}
