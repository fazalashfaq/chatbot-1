import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getReadings, addReading, savePhoto, blobConfigured } from "@/app/lib/storage";
import type { Reading } from "@/app/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET() {
  try {
    const readings = await getReadings();
    return NextResponse.json({ readings, blobConfigured: blobConfigured() });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to load readings";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!blobConfigured()) {
    return NextResponse.json(
      { error: "Storage not configured. Add Vercel Blob (BLOB_READ_WRITE_TOKEN) to save readings." },
      { status: 503 }
    );
  }

  let body: {
    batteryPct?: number;
    estimatedRangeKm?: number;
    odometerKm?: number;
    date?: string;
    notes?: string;
    image?: string;
    mediaType?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { batteryPct, estimatedRangeKm, odometerKm } = body;
  if (
    typeof batteryPct !== "number" ||
    typeof estimatedRangeKm !== "number" ||
    typeof odometerKm !== "number"
  ) {
    return NextResponse.json(
      { error: "battery %, estimated range, and odometer are all required numbers." },
      { status: 400 }
    );
  }
  if (batteryPct < 0 || batteryPct > 100) {
    return NextResponse.json({ error: "Battery % must be between 0 and 100." }, { status: 400 });
  }

  const id = randomUUID();
  let photoUrl: string | undefined;

  if (body.image) {
    try {
      const base64 = body.image.includes(",") ? body.image.split(",")[1] : body.image;
      const mediaType =
        body.mediaType ||
        (body.image.match(/^data:(image\/[a-zA-Z+]+);base64/)?.[1] ?? "image/jpeg");
      const bytes = Buffer.from(base64, "base64");
      photoUrl = await savePhoto(id, bytes, mediaType);
    } catch {
      // Photo is a nice-to-have record; don't fail the whole save if it can't store.
      photoUrl = undefined;
    }
  }

  const reading: Reading = {
    id,
    date: body.date || new Date().toISOString().slice(0, 10),
    createdAt: new Date().toISOString(),
    batteryPct,
    estimatedRangeKm,
    odometerKm,
    photoUrl,
    notes: body.notes,
  };

  try {
    await addReading(reading);
    return NextResponse.json({ reading });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to save reading";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
