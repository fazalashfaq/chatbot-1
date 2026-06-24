import { NextRequest, NextResponse } from "next/server";
import { updateReading, deleteReading } from "@/app/lib/storage";

export const runtime = "nodejs";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};
  for (const key of ["batteryPct", "estimatedRangeKm", "odometerKm"] as const) {
    if (body[key] !== undefined) {
      const n = Number(body[key]);
      if (Number.isNaN(n)) {
        return NextResponse.json({ error: `${key} must be a number` }, { status: 400 });
      }
      patch[key] = n;
    }
  }
  if (typeof body.date === "string") patch.date = body.date;
  if (typeof body.notes === "string") patch.notes = body.notes;

  try {
    const readings = await updateReading(params.id, patch);
    return NextResponse.json({ readings });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update reading";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const readings = await deleteReading(params.id);
    return NextResponse.json({ readings });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to delete reading";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
