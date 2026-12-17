import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getDb, saveDb } from "@/lib/db";
import { withLockMutex } from "@/lib/locks";
import type { EventRegistration } from "@/types/courtix";

const registerSchema = z.object({
  eventId: z.string().min(1),
  participantName: z.string().trim().min(2, "Nama peserta minimal 2 karakter"),
});

export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Silakan masuk terlebih dahulu untuk mendaftar event." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const res = await withLockMutex(() => {
      const db = getDb();
      const evt = db.events.find((e) => e.id === parsed.data.eventId);
      if (!evt) {
        return { status: 404, body: { error: "Event tidak ditemukan" } };
      }
      if (evt.registeredCount >= evt.maxParticipants) {
        return {
          status: 409,
          body: { error: "Maaf, kuota peserta event sudah penuh." },
        };
      }

      const seq = String(100 + db.eventRegistrations.length + 1);
      const registration: EventRegistration = {
        id: `evreg-${Date.now()}-${seq}`,
        eventId: evt.id,
        userId: user.id,
        participantName: parsed.data.participantName,
        ticketCode: `EVT-${evt.id.toUpperCase()}-${seq}`,
        paidAmount: evt.entryFee,
        createdAt: new Date().toISOString(),
      };

      evt.registeredCount += 1;
      db.eventRegistrations.unshift(registration);
      saveDb(db);

      return {
        status: 201,
        body: {
          registration,
          event: evt,
        },
      };
    });

    return NextResponse.json(res.body, { status: res.status });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses pendaftaran event" },
      { status: 500 }
    );
  }
}
