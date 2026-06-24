import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import type { OcrResult } from "@/app/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;

const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-4-8";

const SYSTEM_PROMPT = `You read the instrument cluster / dashboard of a BYD electric vehicle from a photo.
Extract exactly three values:
1. batteryPct: the battery state of charge as a percentage (0-100). Usually shown near a battery icon, often ending in %.
2. estimatedRangeKm: the estimated remaining driving range the dashboard is predicting. A number usually next to "km" or "mi", sometimes labeled "range".
3. odometerKm: the total odometer reading (total distance the car has travelled). Usually a larger number, sometimes labeled "ODO" or "total". Do NOT confuse this with a trip meter (trip A/B) — prefer the total odometer.

Rules:
- Return numbers only (no units, no commas, no thousands separators).
- If a value is not clearly visible, return null for that field.
- Set confidence to "high", "medium", or "low" based on image clarity.
- Respond with ONLY a JSON object, no prose, in this exact shape:
{"batteryPct": <number|null>, "estimatedRangeKm": <number|null>, "odometerKm": <number|null>, "confidence": "<high|medium|low>", "note": "<short note if anything is ambiguous>"}`;

function parseJsonObject(text: string): OcrResult | null {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const obj = JSON.parse(match[0]);
    const num = (v: unknown) =>
      v === null || v === undefined || v === "" || Number.isNaN(Number(v)) ? null : Number(v);
    return {
      batteryPct: num(obj.batteryPct),
      estimatedRangeKm: num(obj.estimatedRangeKm),
      odometerKm: num(obj.odometerKm),
      confidence: ["high", "medium", "low"].includes(obj.confidence) ? obj.confidence : "low",
      note: typeof obj.note === "string" ? obj.note : undefined,
    };
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "OCR not configured. Set ANTHROPIC_API_KEY to enable auto-reading. You can still enter values manually." },
      { status: 503 }
    );
  }

  let body: { image?: string; mediaType?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { image, mediaType } = body;
  if (!image) {
    return NextResponse.json({ error: "Missing image" }, { status: 400 });
  }

  // Accept either a raw base64 string or a data URL.
  const base64 = image.includes(",") ? image.split(",")[1] : image;
  const detectedType = (() => {
    if (mediaType) return mediaType;
    const m = image.match(/^data:(image\/[a-zA-Z+]+);base64/);
    return m ? m[1] : "image/jpeg";
  })();

  const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  const finalType = allowed.includes(detectedType) ? detectedType : "image/jpeg";

  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: 300,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: finalType as "image/jpeg" | "image/png" | "image/webp" | "image/gif",
                data: base64,
              },
            },
            { type: "text", text: "Read the three values from this dashboard." },
          ],
        },
      ],
    });

    const textBlock = message.content.find((c) => c.type === "text");
    const text = textBlock && textBlock.type === "text" ? textBlock.text : "";
    const parsed = parseJsonObject(text);

    if (!parsed) {
      return NextResponse.json(
        { error: "Could not read the dashboard. Enter the values manually." },
        { status: 422 }
      );
    }
    return NextResponse.json(parsed);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "OCR failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
