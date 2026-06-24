"use client";

import { useEffect, useState } from "react";
import type { Reading } from "../lib/types";
import { getUnit, setUnit } from "../lib/unit";
import PushManager from "../components/PushManager";

export default function SettingsPage() {
  const [unit, setU] = useState<"km" | "mi">("km");

  useEffect(() => {
    setU(getUnit());
  }, []);

  function changeUnit(u: "km" | "mi") {
    setUnit(u);
    setU(u);
  }

  async function exportData() {
    const res = await fetch("/api/readings");
    const d = await res.json();
    const blob = new Blob([JSON.stringify(d.readings || [], null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ev-range-readings.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main>
      <header className="header">
        <h1>Settings</h1>
        <p>Reminders, units, and your data.</p>
      </header>

      <div className="card">
        <h2>Daily reminder</h2>
        <p className="muted" style={{ marginTop: 0, marginBottom: 12 }}>
          Get a morning notification to log your dashboard. The reminder time is set by the server
          cron schedule (default 07:00 UTC — adjustable in vercel.json).
        </p>
        <PushManager />
      </div>

      <div className="card">
        <h2>Distance unit</h2>
        <p className="muted" style={{ marginTop: 0, marginBottom: 12 }}>
          Just a display label — the accuracy math is unit-independent.
        </p>
        <div className="row">
          <button
            className={`btn ${unit === "km" ? "" : "secondary"}`}
            onClick={() => changeUnit("km")}
          >
            Kilometres
          </button>
          <button
            className={`btn ${unit === "mi" ? "" : "secondary"}`}
            onClick={() => changeUnit("mi")}
          >
            Miles
          </button>
        </div>
      </div>

      <div className="card">
        <h2>Your data</h2>
        <p className="muted" style={{ marginTop: 0, marginBottom: 12 }}>
          Readings are stored in your own Vercel Blob store. Export a backup any time.
        </p>
        <button className="btn secondary" onClick={exportData}>
          ⬇️ Export readings (JSON)
        </button>
      </div>

      <div className="card">
        <h2>Add to Home Screen</h2>
        <p className="muted">
          In Safari, tap the Share button, then <strong>Add to Home Screen</strong>. Open the app
          from its icon to run it full-screen and enable notifications.
        </p>
      </div>
    </main>
  );
}
