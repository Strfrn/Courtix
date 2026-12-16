import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);

  const venues = db.venues.map((v) => {
    const todayBookingsCount = db.bookings.filter(
      (b) => b.venueId === v.id && b.date === today && b.status === "CONFIRMED"
    ).length;
    return {
      ...v,
      todayBookingsCount,
    };
  });

  return NextResponse.json({ venues });
}
