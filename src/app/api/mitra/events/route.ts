import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getDb, saveDb } from "@/lib/db";
import type { SportEvent } from "@/types/courtix";

const createEventSchema = z.object({
  title: z.string().trim().min(4, "Judul event minimal 4 karakter"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeRange: z.string().trim().min(5, "Rentang waktu wajib diisi"),
  entryFee: z.number().int().min(0),
  maxParticipants: z.number().int().min(4).max(128),
  prizePool: z.string().trim().min(3),
  description: z.string().trim().min(10),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "VENUE_OWNER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const venueId = user.venueId || "venue-1";
  return NextResponse.json({
    events: db.events.filter((e) => e.venueId === venueId),
  });
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "VENUE_OWNER") {
    return NextResponse.json(
      { error: "Forbidden (RBAC): Pembuatan event mitra khusus Pemilik Venue." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data event tidak valid" },
        { status: 400 }
      );
    }

    const db = getDb();
    const venueId = user.venueId || "venue-1";
    const venue = db.venues.find((v) => v.id === venueId);
    if (!venue) {
      return NextResponse.json({ error: "Venue tidak ditemukan" }, { status: 404 });
    }

    const newEvent: SportEvent = {
      id: `evt-mitra-${Date.now()}`,
      title: parsed.data.title,
      sport: venue.sport,
      hostType: "VENUE_HOSTED",
      organizerName: venue.name,
      venueId: venue.id,
      venueName: venue.name,
      date: parsed.data.date,
      timeRange: parsed.data.timeRange,
      entryFee: parsed.data.entryFee,
      maxParticipants: parsed.data.maxParticipants,
      registeredCount: 0,
      prizePool: parsed.data.prizePool,
      description: parsed.data.description,
    };

    db.events.unshift(newEvent);
    saveDb(db);

    return NextResponse.json({ event: newEvent }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal membuat event mitra" },
      { status: 500 }
    );
  }
}
