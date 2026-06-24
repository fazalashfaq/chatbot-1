import { NextRequest, NextResponse } from "next/server";
import webpush from "web-push";
import { getSubscriptions, setSubscriptions, getReadings } from "@/app/lib/storage";

export const runtime = "nodejs";

function vapidReady(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
      process.env.VAPID_PRIVATE_KEY &&
      process.env.VAPID_SUBJECT
  );
}

export async function GET(req: NextRequest) {
  // When CRON_SECRET is set (Vercel sets it automatically for Cron Jobs),
  // require it so the endpoint can't be triggered by anyone.
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  if (!vapidReady()) {
    return NextResponse.json(
      { skipped: true, reason: "VAPID keys not configured" },
      { status: 200 }
    );
  }

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT!,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  );

  const subs = await getSubscriptions();
  if (subs.length === 0) {
    return NextResponse.json({ sent: 0, reason: "no subscribers" });
  }

  // Skip the nudge if today's reading is already in.
  const today = new Date().toISOString().slice(0, 10);
  const readings = await getReadings();
  const alreadyLoggedToday = readings.some((r) => r.date === today);

  const payload = JSON.stringify({
    title: "EV Range Tracker",
    body: alreadyLoggedToday
      ? "Today's reading is in ✅ — tap to review your range accuracy."
      : "Good morning! Snap today's dashboard photo 📸",
    url: alreadyLoggedToday ? "/stats" : "/capture",
  });

  const stillValid: typeof subs = [];
  let sent = 0;
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          payload
        );
        sent++;
        stillValid.push(sub);
      } catch (err: unknown) {
        const code = (err as { statusCode?: number })?.statusCode;
        // 404/410 mean the subscription is gone; drop it. Keep others.
        if (code !== 404 && code !== 410) {
          stillValid.push(sub);
        }
      }
    })
  );

  if (stillValid.length !== subs.length) {
    await setSubscriptions(stillValid);
  }

  return NextResponse.json({ sent });
}
