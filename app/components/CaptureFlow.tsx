"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getUnit } from "../lib/unit";

type Stage = "start" | "reading" | "form" | "saving" | "done";

// Downscale large phone photos before upload/OCR to keep payloads small and fast.
async function fileToScaledDataUrl(file: File, maxDim = 1600): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = dataUrl;
  });

  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  if (scale === 1) return dataUrl;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export default function CaptureFlow() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<Stage>("start");
  const [image, setImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocrNote, setOcrNote] = useState<string | null>(null);

  const [battery, setBattery] = useState("");
  const [range, setRange] = useState("");
  const [odo, setOdo] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const unit = typeof window !== "undefined" ? getUnit() : "km";

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setOcrNote(null);
    setStage("reading");
    try {
      const scaled = await fileToScaledDataUrl(file);
      setImage(scaled);
      // Try OCR; if it fails the user just fills the form manually.
      const res = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: scaled }),
      });
      if (res.ok) {
        const d = await res.json();
        if (d.batteryPct != null) setBattery(String(d.batteryPct));
        if (d.estimatedRangeKm != null) setRange(String(d.estimatedRangeKm));
        if (d.odometerKm != null) setOdo(String(d.odometerKm));
        if (d.confidence === "low" || d.note) {
          setOcrNote(
            d.note
              ? `Auto-read (please double-check): ${d.note}`
              : "Low confidence on the auto-read — please double-check the numbers."
          );
        }
      } else {
        const d = await res.json().catch(() => ({}));
        setOcrNote(d.error || "Couldn't auto-read the dashboard — enter the values below.");
      }
    } catch {
      setOcrNote("Couldn't process the photo — enter the values below.");
    } finally {
      setStage("form");
    }
  }

  async function save() {
    setError(null);
    const b = Number(battery);
    const r = Number(range);
    const o = Number(odo);
    if (!battery || !range || !odo || [b, r, o].some((n) => Number.isNaN(n))) {
      setError("Please fill in all three numbers.");
      return;
    }
    if (b < 0 || b > 100) {
      setError("Battery % must be between 0 and 100.");
      return;
    }
    setStage("saving");
    try {
      const res = await fetch("/api/readings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batteryPct: b,
          estimatedRangeKm: r,
          odometerKm: o,
          date,
          image: image || undefined,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Failed to save.");
        setStage("form");
        return;
      }
      setStage("done");
      setTimeout(() => router.push("/"), 800);
    } catch {
      setError("Network error while saving.");
      setStage("form");
    }
  }

  return (
    <main>
      <header className="header">
        <h1>New reading</h1>
        <p>Capture battery %, estimated range, and odometer.</p>
      </header>

      {stage === "start" && (
        <div className="card">
          <p className="muted">
            Point your camera at the dashboard so the battery %, the estimated range, and the
            odometer are all visible.
          </p>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            📸 Take dashboard photo
          </button>
          <button
            className="btn secondary"
            style={{ marginTop: 10 }}
            onClick={() => setStage("form")}
          >
            Enter manually instead
          </button>
        </div>
      )}

      {stage === "reading" && (
        <div className="card">
          {image && <img src={image} alt="dashboard" className="preview" />}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 14 }}>
            <span className="spinner" style={{ borderTopColor: "#3ddc84" }} />
            <span className="muted">Reading the dashboard…</span>
          </div>
        </div>
      )}

      {(stage === "form" || stage === "saving" || stage === "done") && (
        <div className="card">
          {image && <img src={image} alt="dashboard" className="preview" />}
          {ocrNote && <div className="banner warn">{ocrNote}</div>}

          <label className="field">
            <span>Battery %</span>
            <input
              type="number"
              inputMode="decimal"
              value={battery}
              onChange={(e) => setBattery(e.target.value)}
              placeholder="e.g. 80"
            />
          </label>
          <div className="row">
            <label className="field">
              <span>Estimated range ({unit})</span>
              <input
                type="number"
                inputMode="decimal"
                value={range}
                onChange={(e) => setRange(e.target.value)}
                placeholder="e.g. 320"
              />
            </label>
            <label className="field">
              <span>Odometer ({unit})</span>
              <input
                type="number"
                inputMode="decimal"
                value={odo}
                onChange={(e) => setOdo(e.target.value)}
                placeholder="e.g. 15234"
              />
            </label>
          </div>
          <label className="field">
            <span>Date</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          {error && <div className="banner error">{error}</div>}

          <button
            className="btn"
            style={{ marginTop: 16 }}
            onClick={save}
            disabled={stage === "saving" || stage === "done"}
          >
            {stage === "saving" ? (
              <span className="spinner" />
            ) : stage === "done" ? (
              "Saved ✓"
            ) : (
              "Save reading"
            )}
          </button>
          {!image && (
            <button
              className="btn secondary"
              style={{ marginTop: 10 }}
              onClick={() => fileRef.current?.click()}
            >
              📸 Add a photo
            </button>
          )}
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: "none" }}
        onChange={onFile}
      />
    </main>
  );
}
