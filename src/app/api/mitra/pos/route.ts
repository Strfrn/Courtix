import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getDb, saveDb } from "@/lib/db";
import { buildSlotKey, pruneExpiredLocks, withLockMutex } from "@/lib/locks";
import {
  calculateCommissionAndSettlement,
  calculateSlotPrice,
} from "@/lib/pricing";
import type { Booking } from "@/types/courtix";

const posSchema = z.object({
  courtId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().regex(/^\d{2}:00$/),
  customerName: z.string().trim().min(2, "Nama pelanggan minimal 2 karakter"),
  paymentMethod: z.enum(["CASH", "QRIS"]),
});

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role === "PLAYER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = posSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input POS tidak valid" },
        { status: 400 }
      );
    }

    const res = await withLockMutex(() => {
      const now = Date.now();
      const db = getDb();
      pruneExpiredLocks(db, now);

      const venueId = user.venueId || "venue-1";
      const venue = db.venues.find((v) => v.id === venueId);
      const court = venue?.courts.find((c) => c.id === parsed.data.courtId);
      if (!venue || !court) {
        return {
          status: 404,
          body: { error: "Lapangan tidak ditemukan pada venue Anda." },
        };
      }

      const { date, timeSlot, customerName, paymentMethod } = parsed.data;
      const hour = Number.parseInt(timeSlot.split(":")[0] || "-1", 10);
      if (hour < venue.openHour || hour >= venue.closeHour) {
        return {
          status: 400,
          body: { error: "Jam di luar operasional venue." },
        };
      }

      const booked = db.bookings.some(
        (b) =>
          b.courtId === court.id &&
          b.date === date &&
          b.timeSlot === timeSlot &&
          b.status !== "CANCELLED"
      );
      if (booked) {
        return {
          status: 409,
          body: { error: "Slot ini sudah terpesan (Online atau POS)." },
        };
      }

      const key = buildSlotKey(court.id, date, timeSlot);
      const activeLock = db.locks.find(
        (l) => l.key === key && l.expiresAt > now
      );
      if (activeLock) {
        return {
          status: 409,
          body: {
            error:
              "Slot sedang dikunci oleh pemain online yang melakukan checkout.",
          },
        };
      }

      const pricing = calculateSlotPrice(venue, court, hour, db.promos);
      const { commissionAmount, netSettlement } =
        calculateCommissionAndSettlement(pricing.finalPrice, "WALK_IN_POS");

      const seq = String(100 + db.bookings.length + 1);
      const booking: Booking = {
        id: `pos-${Date.now()}-${seq}`,
        bookingCode: `POS-${date.replace(/-/g, "").slice(2, 6)}-${seq}`,
        venueId: venue.id,
        courtId: court.id,
        courtName: court.name,
        venueName: venue.name,
        sport: venue.sport,
        customerName: `Walk-in (${customerName})`,
        date,
        timeSlot,
        channel: "WALK_IN_POS",
        paymentMethod,
        status: "CONFIRMED",
        basePrice: pricing.basePrice,
        discountAmount: pricing.discountAmount,
        finalPrice: pricing.finalPrice,
        commissionAmount,
        netSettlement,
        splitCount: 1,
        createdAt: new Date().toISOString(),
      };

      db.bookings.unshift(booking);
      saveDb(db);

      return { status: 201, body: { booking } };
    });

    return NextResponse.json(res.body, { status: res.status });
  } catch {
    return NextResponse.json(
      { error: "Gagal mencatat transaksi POS" },
      { status: 500 }
    );
  }
}
