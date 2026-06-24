"use client";

import type { Interval } from "../lib/stats";

/**
 * Scatter of predicted (x) vs actual (y) km-per-percent for each interval, with a
 * dashed y=x "perfect" line. Points below the line => the car over-estimates range.
 */
export default function Chart({ intervals, unit }: { intervals: Interval[]; unit: string }) {
  const W = 320;
  const H = 220;
  const pad = 34;

  if (intervals.length === 0) {
    return <p className="muted">No driving intervals to plot yet.</p>;
  }

  const xs = intervals.map((i) => i.predictedKmPerPct);
  const ys = intervals.map((i) => i.actualKmPerPct);
  const lo = Math.min(...xs, ...ys);
  const hi = Math.max(...xs, ...ys);
  const span = hi - lo || 1;
  const min = lo - span * 0.1;
  const max = hi + span * 0.1;

  const sx = (v: number) => pad + ((v - min) / (max - min)) * (W - pad - 8);
  const sy = (v: number) => H - pad - ((v - min) / (max - min)) * (H - pad - 8);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Predicted vs actual range">
      {/* axes */}
      <line x1={pad} y1={H - pad} x2={W - 8} y2={H - pad} stroke="#273156" strokeWidth="1" />
      <line x1={pad} y1={8} x2={pad} y2={H - pad} stroke="#273156" strokeWidth="1" />
      {/* perfect (y=x) line */}
      <line
        x1={sx(min)}
        y1={sy(min)}
        x2={sx(max)}
        y2={sy(max)}
        stroke="#3ddc84"
        strokeWidth="1.5"
        strokeDasharray="5 5"
        opacity="0.7"
      />
      {/* points */}
      {intervals.map((iv, i) => (
        <circle
          key={i}
          cx={sx(iv.predictedKmPerPct)}
          cy={sy(iv.actualKmPerPct)}
          r="4"
          fill={iv.ratio < 1 ? "#ffb84d" : "#3ddc84"}
          opacity="0.9"
        />
      ))}
      {/* labels */}
      <text x={(W + pad) / 2} y={H - 6} fill="#9aa3c7" fontSize="10" textAnchor="middle">
        Predicted {unit}/% (dashboard)
      </text>
      <text
        x={12}
        y={(H - pad) / 2}
        fill="#9aa3c7"
        fontSize="10"
        textAnchor="middle"
        transform={`rotate(-90 12 ${(H - pad) / 2})`}
      >
        Actual {unit}/% (driven)
      </text>
    </svg>
  );
}
