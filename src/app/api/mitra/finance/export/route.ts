import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { generateFinanceCsv } from "@/lib/analytics";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "VENUE_OWNER") {
    return NextResponse.json(
      { error: "Forbidden (RBAC): Ekspor keuangan hanya untuk Pemilik Venue." },
      { status: 403 }
    );
  }

  const db = getDb();
  const venueId = user.venueId || "venue-1";
  const bookings = db.bookings.filter((b) => b.venueId === venueId);
  const csv = generateFinanceCsv(bookings);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition":
        'attachment; filename="laporan-keuangan-courtix.csv"',
    },
  });
}
