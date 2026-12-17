import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { acquireSlotLock, buildSlotKey, releaseSlotLock } from "@/lib/locks";

const lockSchema = z.object({
  venueId: z.string().min(1),
  courtId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().regex(/^\d{2}:00$/),
});

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu untuk mengunci slot." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = lockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Parameter slot tidak valid" },
        { status: 400 }
      );
    }

    const result = await acquireSlotLock({
      ...parsed.data,
      userId: user.id,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({ lock: result.lock }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses penguncian slot" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = lockSchema.pick({ courtId: true, date: true, timeSlot: true }).safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
    }

    const key = buildSlotKey(
      parsed.data.courtId,
      parsed.data.date,
      parsed.data.timeSlot
    );
    const released = await releaseSlotLock(key, user.id);
    return NextResponse.json({ released });
  } catch {
    return NextResponse.json(
      { error: "Gagal melepas kunci slot" },
      { status: 500 }
    );
  }
}
