import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, saveDb } from "@/lib/db";
import { buildSlotKey, withLockMutex } from "@/lib/locks";
import { verifyWebhookSignature } from "@/lib/pricing";

const webhookSchema = z.object({
  event: z.literal("PAYMENT_SUCCEEDED"),
  bookingId: z.string().min(1),
  bookingCode: z.string().min(1),
  amount: z.number().nonnegative(),
  paymentMethod: z.enum(["QRIS", "VIRTUAL_ACCOUNT", "E_WALLET"]),
  paidAt: z.string().min(1),
});

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-courtix-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      {
        error:
          "Unauthorized Webhook: Tanda tangan HMAC-SHA256 tidak valid atau tidak ditemukan.",
      },
      { status: 401 }
    );
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: "Payload webhook bukan JSON valid" },
      { status: 400 }
    );
  }

  const parsed = webhookSchema.safeParse(parsedBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Struktur payload webhook tidak valid" },
      { status: 400 }
    );
  }

  const res = await withLockMutex(() => {
    const db = getDb();
    const booking = db.bookings.find((b) => b.id === parsed.data.bookingId);
    if (!booking) {
      return { status: 404, body: { error: "Booking tidak ditemukan" } };
    }
    if (booking.finalPrice !== parsed.data.amount) {
      return {
        status: 400,
        body: { error: "Nominal pembayaran webhook tidak sesuai tagihan." },
      };
    }

    booking.status = "CONFIRMED";
    const key = buildSlotKey(booking.courtId, booking.date, booking.timeSlot);
    db.locks = db.locks.filter((l) => l.key !== key);
    saveDb(db);

    return {
      status: 200,
      body: {
        verified: true,
        booking,
      },
    };
  });

  return NextResponse.json(res.body, { status: res.status });
}
