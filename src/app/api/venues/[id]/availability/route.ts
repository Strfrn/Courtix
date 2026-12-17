import { NextRequest, NextResponse } from "next/server";
import { getDb, saveDb } from "@/lib/db";
import { getVenueAvailability, pruneExpiredLocks } from "@/lib/locks";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const dateParam =
    request.nextUrl.searchParams.get("date") ||
    new Date().toISOString().slice(0, 10);

  const db = getDb();
  if (pruneExpiredLocks(db)) {
    saveDb(db);
  }

  const venue = db.venues.find((v) => v.id === id);
  if (!venue) {
    return NextResponse.json(
      { error: "Venue tidak ditemukan" },
      { status: 404 }
    );
  }

  const courts = getVenueAvailability(db, venue, dateParam);
  return NextResponse.json({
    venue,
    date: dateParam,
    courts,
  });
}
