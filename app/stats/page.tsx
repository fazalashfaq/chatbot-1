"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Reading } from "../lib/types";
import { analyze, MIN_INTERVALS } from "../lib/stats";
import { getUnit } from "../lib/unit";
import Chart from "../components/Chart";

export default function StatsPage() {
  const [readings, setReadings] = useState<Reading[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const unit = typeof window !== "undefined" ? getUnit() : "km";

  useEffect(() => {
    fetch("/api/readings")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setReadings(d.readings || []);
      })
      .catch(() => setError("Could not load readings."));
  }, []);

  const a = analyze(readings || []);
  const progress = Math.min(100, Math.round((a.n / MIN_INTERVALS) * 100));

  return (
    <main>
      <header className="header">
        <h1>Range accuracy</h1>
        <p>How close the dashboard estimate is to reality.</p>
      </header>

      {error && <div className="banner error">{error}</div>}

      <div className="card">
        <h2>Verdict</h2>
        <p className="verdict">
          {a.significant && a.n > 0 ? (
            <>
              Dashboard{" "}
              {a.biasPct > 0 ? (
                <span className="lo">over-estimates by {Math.abs(a.biasPct).toFixed(1)}%</span>
              ) : a.biasPct < 0 ? (
                <span className="hi">under-estimates by {Math.abs(a.biasPct).toFixed(1)}%</span>
              ) : (
                <span className="hi">spot on</span>
              )}{" "}
              on average.
            </>
          ) : (
            a.verdict
          )}
        </p>
        {!a.significant && (
          <div style={{ marginTop: 14 }}>
            <div
              style={{
                height: 8,
                background: "#1c2440",
                borderRadius: 999,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${progress}%`,
                  height: "100%",
                  background: "#3ddc84",
                  transition: "width 0.4s",
                }}
              />
            </div>
            <p className="muted" style={{ marginTop: 8 }}>
              {a.n} of {MIN_INTERVALS} driving intervals collected for a statistically reliable
              result.
            </p>
          </div>
        )}
      </div>

      {a.n > 0 && (
        <>
          <div className="card">
            <h2>The numbers</h2>
            <div className="stat-grid">
              <div className="stat">
                <div className="label">Avg accuracy</div>
                <div className="value">
                  {(a.meanRatio * 100).toFixed(0)}
                  <small>%</small>
                </div>
              </div>
              <div className="stat">
                <div className="label">Day-to-day spread</div>
                <div className="value">
                  ±{(a.variability * 100).toFixed(0)}
                  <small>%</small>
                </div>
              </div>
              <div className="stat">
                <div className="label">Bias</div>
                <div className="value" style={{ color: a.biasPct > 0 ? "#ffb84d" : "#3ddc84" }}>
                  {a.biasPct > 0 ? "+" : ""}
                  {a.biasPct.toFixed(1)}
                  <small>%</small>
                </div>
              </div>
              <div className="stat">
                <div className="label">Driving intervals</div>
                <div className="value">{a.n}</div>
              </div>
            </div>
            <p className="muted" style={{ marginTop: 12, fontSize: 13 }}>
              Avg accuracy is how far you actually drove per 1% battery versus what the dashboard
              promised. 100% = perfect. Below 100% = the car is optimistic. Bias is the average
              error (positive = over-estimates range).
              {a.significant && a.ci95 > 0 && (
                <> 95% confidence: {(a.meanRatio * 100).toFixed(0)}% ± {(a.ci95 * 100).toFixed(0)}%.</>
              )}
            </p>
          </div>

          <div className="card">
            <h2>Predicted vs actual</h2>
            <Chart intervals={a.intervals} unit={unit} />
            <p className="muted" style={{ fontSize: 13 }}>
              Each dot is one interval between readings. The dashed line is a perfect estimate.
              Dots below the line mean the car promised more range than you got.
            </p>
          </div>
        </>
      )}

      {a.n === 0 && !error && (
        <div className="card">
          <div className="center-empty">
            <div className="big">📊</div>
            <p>Not enough data to analyze yet.</p>
            <Link href="/capture" className="linklike">
              Add a reading →
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
