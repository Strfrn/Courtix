import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getDb, saveDb } from "@/lib/db";
import { buildSlotKey, pruneExpiredLocks, withLockMutex } from "@/lib/locks";
import {
  calculateCommissionAndSettlement,
  calculateSlotPrice,
  calculateSplitBill,
  signWebhookPayload,
} from "@/lib/pricing";
import type { Booking } from "@/types/courtix";

const checkoutSchema = z.object({
  venueId: z.string().min(1),
  courtId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().regex(/^\d{2}:00$/),
  paymentMethod: z.enum(["QRIS", "VIRTUAL_ACCOUNT", "E_WALLET"]),
  splitCount: z.number().int().min(1).max(20).default(1),
});

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu untuk checkout." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Data checkout tidak valid" },
        { status: 400 }
      );
    }

    const res = await withLockMutex(() => {
      const now = Date.now();
      const db = getDb();
      pruneExpiredLocks(db, now);

      const { venueId, courtId, date, timeSlot, paymentMethod, splitCount } =
        parsed.data;

      const venue = db.venues.find((v) => v.id === venueId);
      const court = venue?.courts.find((c) => c.id === courtId);
      if (!venue || !court) {
        return {
          status: 404,
          body: { error: "Venue atau lapangan tidak ditemukan" },
        };
      }

      const alreadyBooked = db.bookings.some(
        (b) =>
          b.courtId === courtId &&
          b.date === date &&
          b.timeSlot === timeSlot &&
          b.status !== "CANCELLED"
      );
      if (alreadyBooked) {
        return {
          status: 409,
          body: { error: "Slot sudah terpesan oleh pemain lain." },
        };
      }

      const key = buildSlotKey(courtId, date, timeSlot);
      const existingLock = db.locks.find(
        (l) => l.key === key && l.expiresAt > now
      );
      if (existingLock && existingLock.userId !== user.id) {
        return {
          status: 409,
          body: { error: "Slot sedang dikunci oleh pengguna lain." },
        };
      }

      const hour = Number.parseInt(timeSlot.split(":")[0] || "0", 10);
      const pricing = calculateSlotPrice(venue, court, hour, db.promos);
      const { commissionAmount, netSettlement } =
        calculateCommissionAndSettlement(pricing.finalPrice, "ONLINE");
      const splitInfo = calculateSplitBill(pricing.finalPrice, splitCount);

      const seq = String(100 + db.bookings.length + 1);
      const bookingId = `bk-${Date.now()}-${seq}`;
      const bookingCode = `CTX-${date.replace(/-/g, "").slice(2, 6)}-${seq}`;

      const booking: Booking = {
        id: bookingId,
        bookingCode,
        venueId: venue.id,
        courtId: court.id,
        courtName: court.name,
        venueName: venue.name,
        sport: venue.sport,
        userId: user.id,
        customerName: user.name,
        date,
        timeSlot,
        channel: "ONLINE",
        paymentMethod,
        status: "PENDING_PAYMENT",
        basePrice: pricing.basePrice,
        discountAmount: pricing.discountAmount,
        finalPrice: pricing.finalPrice,
        commissionAmount,
        netSettlement,
        splitCount: splitInfo.splitCount,
        createdAt: new Date().toISOString(),
      };

      db.bookings.unshift(booking);
      saveDb(db);

      const webhookPayloadObj = {
        event: "PAYMENT_SUCCEEDED",
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        amount: booking.finalPrice,
        paymentMethod: booking.paymentMethod,
        paidAt: new Date().toISOString(),
      };
      const simulatedWebhookRaw = JSON.stringify(webhookPayloadObj);
      const simulatedSignature = signWebhookPayload(simulatedWebhookRaw);

      return {
        status: 201,
        body: {
          booking,
          splitInfo,
          simulatedWebhookRaw,
          simulatedSignature,
        },
      };
    });

    return NextResponse.json(res.body, { status: res.status });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses checkout" },
      { status: 500 }
    );
  }
}
