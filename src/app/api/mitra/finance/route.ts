import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "VENUE_OWNER") {
    return NextResponse.json(
      {
        error:
          "Forbidden (RBAC): Laporan Keuangan & Settlement hanya dapat diakses oleh Pemilik Venue.",
      },
      { status: 403 }
    );
  }

  const db = getDb();
  const venueId = user.venueId || "venue-1";
  const bookings = db.bookings.filter((b) => b.venueId === venueId);

  const onlineRevenue = bookings
    .filter((b) => b.channel === "ONLINE")
    .reduce((sum, b) => sum + b.finalPrice, 0);
  const posRevenue = bookings
    .filter((b) => b.channel === "WALK_IN_POS")
    .reduce((sum, b) => sum + b.finalPrice, 0);
  const totalCommission = bookings.reduce(
    (sum, b) => sum + b.commissionAmount,
    0
  );
  const netSettlement = bookings.reduce((sum, b) => sum + b.netSettlement, 0);

  return NextResponse.json({
    venueId,
    onlineRevenue,
    posRevenue,
    grossRevenue: onlineRevenue + posRevenue,
    totalCommission,
    netSettlement,
    transactions: bookings,
  });
}
