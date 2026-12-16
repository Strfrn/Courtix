import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role === "PLAYER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const venueId = user.venueId || "venue-1";
  const venue = db.venues.find((v) => v.id === venueId);
  const venueBookings = db.bookings.filter((b) => b.venueId === venueId);
  const today = new Date().toISOString().slice(0, 10);
  const todayBookings = venueBookings.filter((b) => b.date === today);

  const totalSlotsToday = (venue?.courts.length || 3) * 14;
  const occupancyRate = Math.round(
    (todayBookings.length / totalSlotsToday) * 100
  );

  // Omit financial summary when accessed by CASHIER
  const isOwner = user.role === "VENUE_OWNER";
  const grossRevenue = isOwner
    ? venueBookings.reduce((sum, b) => sum + b.finalPrice, 0)
    : undefined;
  const totalCommission = isOwner
    ? venueBookings.reduce((sum, b) => sum + b.commissionAmount, 0)
    : undefined;
  const netSettlement = isOwner
    ? venueBookings.reduce((sum, b) => sum + b.netSettlement, 0)
    : undefined;

  return NextResponse.json({
    venue,
    todayBookings,
    totalBookingsCount: venueBookings.length,
    occupancyRate,
    isOwner,
    financialSummary: isOwner
      ? { grossRevenue, totalCommission, netSettlement }
      : null,
  });
}
