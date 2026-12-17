import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getDb, saveDb } from "@/lib/db";
import {
  buildAiOperationalSummary,
  computeHourlyOccupancy,
} from "@/lib/analytics";

const toggleSchema = z.object({
  promoId: z.string().min(1),
  active: z.boolean(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "VENUE_OWNER") {
    return NextResponse.json(
      { error: "Forbidden (RBAC): Khusus Pemilik Venue." },
      { status: 403 }
    );
  }

  const db = getDb();
  const venueId = user.venueId || "venue-1";
  return NextResponse.json({
    hourlyOccupancy: computeHourlyOccupancy(db, venueId),
    promos: db.promos.filter((p) => p.venueId === venueId),
    insight: buildAiOperationalSummary(db, venueId),
  });
}

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "VENUE_OWNER") {
    return NextResponse.json(
      { error: "Forbidden (RBAC): Khusus Pemilik Venue." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = toggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Input tidak valid" }, { status: 400 });
    }

    const db = getDb();
    const venueId = user.venueId || "venue-1";
    const promo = db.promos.find(
      (p) => p.id === parsed.data.promoId && p.venueId === venueId
    );
    if (!promo) {
      return NextResponse.json(
        { error: "Aturan promo tidak ditemukan" },
        { status: 404 }
      );
    }

    promo.active = parsed.data.active;
    saveDb(db);

    return NextResponse.json({
      promo,
      promos: db.promos.filter((p) => p.venueId === venueId),
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memperbarui promo AI" },
      { status: 500 }
    );
  }
}
