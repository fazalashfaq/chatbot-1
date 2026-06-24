import { NextRequest, NextResponse } from "next/server";
import { addSubscription, blobConfigured } from "@/app/lib/storage";
import type { PushSubscriptionRecord } from "@/app/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!blobConfigured()) {
    return NextResponse.json(
      { error: "Storage not configured; cannot save the subscription." },
      { status: 503 }
    );
  }

  let body: { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (!body.endpoint || !body.keys?.p256dh || !body.keys?.auth) {
    return NextResponse.json({ error: "Invalid push subscription" }, { status: 400 });
  }

  const record: PushSubscriptionRecord = {
    endpoint: body.endpoint,
    keys: { p256dh: body.keys.p256dh, auth: body.keys.auth },
    createdAt: new Date().toISOString(),
  };

  try {
    await addSubscription(record);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to save subscription";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
