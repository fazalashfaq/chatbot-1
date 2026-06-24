"use client";

import { useEffect, useState } from "react";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

export default function PushManager() {
  const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const [status, setStatus] = useState<"idle" | "subscribing" | "subscribed" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);
  const [standalone, setStandalone] = useState(true);

  useEffect(() => {
    const ok =
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window;
    setSupported(ok);
    // On iOS, web push only works once the app is added to the Home Screen.
    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      // @ts-expect-error iOS Safari only
      window.navigator.standalone === true;
    setStandalone(Boolean(isStandalone));

    if (ok && Notification.permission === "granted") {
      navigator.serviceWorker.ready.then((reg) =>
        reg.pushManager.getSubscription().then((sub) => {
          if (sub) setStatus("subscribed");
        })
      );
    }
  }, []);

  async function enable() {
    setMessage(null);
    if (!vapidKey) {
      setStatus("error");
      setMessage("Push keys aren't configured yet (set VAPID keys to enable reminders).");
      return;
    }
    setStatus("subscribing");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus("error");
        setMessage("Notifications permission was not granted.");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey) as BufferSource,
      });
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to register subscription");
      }
      setStatus("subscribed");
      setMessage("Daily reminders are on. You'll get a nudge each morning.");
    } catch (e) {
      setStatus("error");
      setMessage(e instanceof Error ? e.message : "Could not enable notifications.");
    }
  }

  if (!supported) {
    return (
      <p className="muted">
        This browser doesn't support web push notifications. Use a daily phone alarm or calendar
        reminder as a fallback.
      </p>
    );
  }

  return (
    <div>
      {!standalone && (
        <div className="banner warn">
          On iPhone, add this app to your Home Screen first (Share → Add to Home Screen), then open
          it from the icon to enable reminders.
        </div>
      )}
      {status === "subscribed" ? (
        <div className="banner info">Daily reminders are on ✓</div>
      ) : (
        <button className="btn" onClick={enable} disabled={status === "subscribing"}>
          {status === "subscribing" ? <span className="spinner" /> : "🔔 Enable daily reminder"}
        </button>
      )}
      {message && status !== "subscribed" && (
        <p className="muted" style={{ marginTop: 10 }}>
          {message}
        </p>
      )}
    </div>
  );
}
