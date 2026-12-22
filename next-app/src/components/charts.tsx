"use client";

import { useId } from "react";

export function LineChart({
  values,
  labels,
  color = "var(--accent)",
  suffix = "",
  max,
  height = 190,
  rtl = false,
  ariaLabel = "chart",
}: {
  values: number[];
  labels?: string[];
  color?: string;
  suffix?: string;
  max?: number;
  height?: number;
  rtl?: boolean;
  ariaLabel?: string;
}) {
  const id = useId().replace(/:/g, "");

  if (!values.length) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-dashed border-line text-xs text-faint"
        style={{ height }}
      >
        —
      </div>
    );
  }

  const width = 640;
  const padX = 34;
  const padY = 22;
  const top = max ?? Math.max(...values, 10) * 1.12;
  const bottom = 0;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;
  const step = values.length > 1 ? usableW / (values.length - 1) : 0;
  const points = values.map((value, index) => {
    // In RTL the newest sample sits on the left, mirroring the reading order.
    const slot = rtl ? values.length - 1 - index : index;
    const x = padX + (values.length > 1 ? slot * step : usableW / 2);
    const y = padY + usableH - ((value - bottom) / (top - bottom)) * usableH;
    return [x, y] as const;
  });
  const polyline = points.map(([x, y]) => `${x},${y}`).join(" ");
  const area = `${padX},${height - padY} ${polyline} ${padX + usableW},${height - padY}`;
  const axisX = rtl ? width - padX + 8 : padX - 8;
  const axisAnchor = rtl ? "start" : "end";

  return (
    <div
      className="relative overflow-hidden rounded-xl border border-line bg-surface/50"
      style={{ height }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={ariaLabel}
        style={{ maxHeight: height }}
      >
        <defs>
          <linearGradient id={`fill-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
          <marker id={id} orient="auto" markerWidth={10} markerHeight={7}>
            <polygon points="0 0 10 3.5 10 7" fill={color} />
          </marker>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padY + usableH - ratio * usableH;
          return (
            <g key={ratio}>
              <line
                x1={padX}
                x2={width - padX}
                y1={y}
                y2={y}
                stroke="var(--border)"
                strokeWidth={1}
                strokeDasharray="4 6"
              />
              <text
                x={axisX}
                y={y + 3}
                textAnchor={axisAnchor}
                fontSize="10"
                fill="var(--ink-faint)"
              >
                {Math.round(top * ratio)}
              </text>
            </g>
          );
        })}

        <polygon points={area} fill={`url(#fill-${id})`} />
        <polyline
          points={polyline}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
          markerEnd={`url(#${id})`}
        />

        {points.map(([x, y], index) => (
          <g key={index}>
            <circle
              cx={x}
              cy={y}
              r={index === points.length - 1 ? 4 : 3.2}
              fill={index === points.length - 1 ? color : "var(--surface)"}
              stroke={color}
              strokeWidth={2}
            />
            {labels?.[index] ? (
              <text
                x={x}
                y={height - 4}
                textAnchor="middle"
                fontSize={8.5}
                fill="var(--ink-faint)"
              >
                {labels[index]}
              </text>
            ) : null}
          </g>
        ))}

        <text
          x={rtl ? padX : width - padX}
          y={padY - 8}
          textAnchor={rtl ? "start" : "end"}
          fontSize={9}
          fill="var(--ink-faint)"
        >
          {Math.round(values[values.length - 1])}
          {suffix}
        </text>
      </svg>
    </div>
  );
}

export function BarChart({
  values,
  labels,
  height = 120,
  rtl = false,
}: {
  values: number[];
  labels: string[];
  height?: number;
  rtl?: boolean;
}) {
  const max = Math.max(...values, 1);
  return (
    <div
      className="flex items-end gap-2"
      style={{ height }}
      dir={rtl ? "rtl" : "ltr"}
    >
      {values.map((value, index) => (
        <div
          key={`${labels[index]}-${index}`}
          className="relative flex h-full flex-1 flex-col justify-end gap-1 transition-transform hover:scale-105"
        >
          <div
            className="w-full rounded-t-md rounded-b-0 bg-accent/70 transition-[height] duration-300 ease-out"
            style={{ height: `${Math.max(4, (value / max) * 100)}%` }}
            title={`${labels[index]}: ${value}`}
          />
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 text-[9px] capitalize text-faint">
            {labels[index]}
          </span>
        </div>
      ))}
    </div>
  );
}
