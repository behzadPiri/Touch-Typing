import type { Metadata, Viewport } from "next";
import { Inter, Vazirmatn } from "next/font/google";
import Script from "next/script";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { AppProvider } from "@/lib/store";
import "./globals.css";
import "./states.css";

const vazirmatn = Vazirmatn({
  variable: "--font-vazirmatn",
  subsets: ["arabic", "latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata = {
  metadataBase: new URL("https://touch-typing.app"),
  title: {
    default: "Touch Typing — Typing Trainer",
    template: "%s · Touch Typing",
  },
  description:
    "Learn touch typing in Persian and English with virtual keyboard, live stats, and stage-by-stage progress tracking.",
  keywords: "touch typing, typing trainer, persian typing, english typing",
  authors: [{ name: "Touch Typing" }],
  openGraph: {
    title: "Touch Typing — Typing Trainer",
    description: "Learn touch typing in Persian and English with virtual keyboard, live stats, and stage-by-stage progress tracking.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Touch Typing — Typing Trainer",
    description: "Learn touch typing in Persian and English with virtual keyboard, live stats, and stage-by-stage progress tracking.",
  },
  applicationName: "Touch Typing",
} satisfies Metadata;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="fa"
      dir="rtl"
      data-theme="dark"
      data-scroll-behavior="smooth"
      className={`${vazirmatn.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <body className="antialiased">
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=JSON.parse(localStorage.getItem("ttt.settings.v1")||"{}");var u=JSON.parse(localStorage.getItem("ttt.ui.v1")||"{}");var d=document.documentElement;if(s.theme)d.dataset.theme=s.theme;if(s.fontSize)d.dataset.fontSize=s.fontSize;if(u.lang){d.lang=u.lang;d.dir=u.lang==="fa"?"rtl":"ltr";}}catch(e){}})();`,
          }}
        />
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}