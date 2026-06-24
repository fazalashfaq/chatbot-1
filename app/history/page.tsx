"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Reading } from "../lib/types";
import { getUnit } from "../lib/unit";

export default function HistoryPage() {
  const [readings, setReadings] = useState<Reading[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Reading | null>(null);
  const [busy, setBusy] = useState(false);
  const unit = typeof window !== "undefined" ? getUnit() : "km";

  function load() {
    fetch("/api/readings")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setReadings(d.readings || []);
      })
      .catch(() => setError("Could not load readings."));
  }

  useEffect(load, []);

  async function remove(id: string) {
    if (!confirm("Delete this reading?")) return;
    setBusy(true);
    const res = await fetch(`/api/readings/${id}`, { method: "DELETE" });
    const d = await res.json();
    setBusy(false);
    if (res.ok) setReadings(d.readings);
    else setError(d.error || "Failed to delete.");
  }

  async function saveEdit() {
    if (!editing) return;
    setBusy(true);
    const res = await fetch(`/api/readings/${editing.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        batteryPct: editing.batteryPct,
        estimatedRangeKm: editing.estimatedRangeKm,
        odometerKm: editing.odometerKm,
        date: editing.date,
      }),
    });
    const d = await res.json();
    setBusy(false);
    if (res.ok) {
      setReadings(d.readings);
      setEditing(null);
    } else {
      setError(d.error || "Failed to save.");
    }
  }

  const sorted = [...(readings || [])].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <main>
      <header className="header">
        <h1>History</h1>
        <p>{readings ? `${readings.length} reading${readings.length === 1 ? "" : "s"}` : "…"}</p>
      </header>

      {error && <div className="banner error">{error}</div>}

      {readings && readings.length === 0 && (
        <div className="card">
          <div className="center-empty">
            <div className="big">🚗</div>
            <p>No readings yet.</p>
            <Link href="/capture" className="linklike">
              Capture your first dashboard →
            </Link>
          </div>
        </div>
      )}

      {sorted.length > 0 && (
        <div className="card">
          {sorted.map((r) => (
            <div className="reading-item" key={r.id}>
              {r.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.photoUrl} alt="dashboard" />
              ) : (
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 10,
                    background: "#1c2440",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  🔋
                </div>
              )}
              <div className="meta">
                <div className="date">{r.date}</div>
                <div className="nums">
                  {r.batteryPct}% · {r.estimatedRangeKm} {unit} range · {r.odometerKm.toLocaleString()}{" "}
                  {unit}
                </div>
              </div>
              <button
                className="btn secondary"
                style={{ width: "auto", padding: "8px 12px" }}
                onClick={() => setEditing(r)}
              >
                Edit
              </button>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="card">
          <h2>Edit reading</h2>
          <label className="field">
            <span>Battery %</span>
            <input
              type="number"
              value={editing.batteryPct}
              onChange={(e) => setEditing({ ...editing, batteryPct: Number(e.target.value) })}
            />
          </label>
          <div className="row">
            <label className="field">
              <span>Range ({unit})</span>
              <input
                type="number"
                value={editing.estimatedRangeKm}
                onChange={(e) => setEditing({ ...editing, estimatedRangeKm: Number(e.target.value) })}
              />
            </label>
            <label className="field">
              <span>Odometer ({unit})</span>
              <input
                type="number"
                value={editing.odometerKm}
                onChange={(e) => setEditing({ ...editing, odometerKm: Number(e.target.value) })}
              />
            </label>
          </div>
          <label className="field">
            <span>Date</span>
            <input
              type="date"
              value={editing.date}
              onChange={(e) => setEditing({ ...editing, date: e.target.value })}
            />
          </label>
          <button className="btn" style={{ marginTop: 14 }} onClick={saveEdit} disabled={busy}>
            {busy ? <span className="spinner" /> : "Save changes"}
          </button>
          <button
            className="btn danger"
            style={{ marginTop: 10 }}
            onClick={() => remove(editing.id)}
            disabled={busy}
          >
            Delete reading
          </button>
          <button
            className="btn secondary"
            style={{ marginTop: 10 }}
            onClick={() => setEditing(null)}
            disabled={busy}
          >
            Cancel
          </button>
        </div>
      )}
    </main>
  );
}
