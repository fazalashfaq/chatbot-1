"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Reading } from "./lib/types";
import { analyze } from "./lib/stats";
import { getUnit } from "./lib/unit";

export default function TodayPage() {
  const [readings, setReadings] = useState<Reading[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [unit, setU] = useState<"km" | "mi">("km");

  useEffect(() => {
    setU(getUnit());
    fetch("/api/readings")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setReadings(d.readings || []);
      })
      .catch(() => setError("Could not load your readings."));
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const list = readings || [];
  const loggedToday = list.some((r) => r.date === today);
  const latest = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const analysis = analyze(list);

  return (
    <main>
      <header className="header">
        <h1>EV Range Tracker</h1>
        <p>
          {new Date().toLocaleDateString(undefined, {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </p>
      </header>

      {error && <div className="banner error">{error}</div>}

      <div className="card">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>Today's reading</h2>
          <span className={`pill ${loggedToday ? "ok" : ""}`}>
            {loggedToday ? "Logged ✓" : "Not yet"}
          </span>
        </div>
        <p className="muted" style={{ marginTop: 10 }}>
          {loggedToday
            ? "Nice — you've logged today's dashboard. See you tomorrow morning."
            : "Snap a photo of your dashboard showing battery %, range, and odometer."}
        </p>
        {!loggedToday && (
          <Link href="/capture" style={{ textDecoration: "none" }}>
            <button className="btn" style={{ marginTop: 6 }}>
              📸 Capture today's dashboard
            </button>
          </Link>
        )}
        {loggedToday && (
          <Link href="/capture" style={{ textDecoration: "none" }}>
            <button className="btn secondary" style={{ marginTop: 6 }}>
              Add another reading
            </button>
          </Link>
        )}
      </div>

      {latest && (
        <div className="card">
          <h2>Latest reading</h2>
          <div className="stat-grid">
            <div className="stat">
              <div className="label">Battery</div>
              <div className="value">
                {latest.batteryPct}
                <small>%</small>
              </div>
            </div>
            <div className="stat">
              <div className="label">Est. range</div>
              <div className="value">
                {latest.estimatedRangeKm}
                <small> {unit}</small>
              </div>
            </div>
            <div className="stat">
              <div className="label">Odometer</div>
              <div className="value">
                {latest.odometerKm.toLocaleString()}
                <small> {unit}</small>
              </div>
            </div>
            <div className="stat">
              <div className="label">Logged</div>
              <div className="value" style={{ fontSize: 18, marginTop: 8 }}>
                {latest.date}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h2>Accuracy so far</h2>
        <p className="verdict muted">{analysis.verdict}</p>
        {analysis.n > 0 && (
          <div style={{ marginTop: 12 }}>
            <Link href="/stats" className="linklike">
              View full analysis →
            </Link>
          </div>
        )}
      </div>

      {readings === null && !error && <div className="banner info">Loading…</div>}
    </main>
  );
}
