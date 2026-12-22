import { ImageResponse } from "next/og";

export const alt = "Touch Typing — Persian and English typing trainer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #0b1220 0%, #141c2e 100%)",
          color: "#e6edf7",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <span
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 92,
              height: 92,
              borderRadius: 24,
              background: "rgba(45, 212, 191, 0.16)",
              color: "#2dd4bf",
              fontSize: 52,
            }}
          >
            ⌨
          </span>
          <span style={{ fontSize: 46, color: "#2dd4bf", fontWeight: 600 }}>
            Touch Typing
          </span>
        </div>
        <div style={{ marginTop: 28, fontSize: 68, fontWeight: 700 }}>
          Persian &amp; English
        </div>
        <div style={{ marginTop: 16, fontSize: 34, color: "#9fb0c9" }}>
          Learn touch typing, stage by stage
        </div>
        <div
          style={{
            marginTop: 36,
            display: "flex",
            gap: 14,
            fontSize: 24,
            color: "#7c8aa0",
          }}
        >
          <span>Live WPM</span>
          <span>·</span>
          <span>Accuracy</span>
          <span>·</span>
          <span>Virtual keyboard</span>
        </div>
      </div>
    ),
    size,
  );
}
