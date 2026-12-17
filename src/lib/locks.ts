import type { CourtixDatabase, SlotLock, Venue } from "@/types/courtix";
import { getDb, saveDb } from "./db";
import { calculateSlotPrice } from "./pricing";

export const LOCK_TTL_MS = 10 * 60 * 1000; // 10 minutes

// In-process mutex queue to prevent concurrent race conditions on the JSON store
let lockMutex: Promise<void> = Promise.resolve();

export function withLockMutex<T>(fn: () => Promise<T> | T): Promise<T> {
  const next = lockMutex.then(() => fn());
  lockMutex = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export function buildSlotKey(
  courtId: string,
  date: string,
  timeSlot: string
): string {
  return `${courtId}:${date}:${timeSlot}`;
}

export function pruneExpiredLocks(
  db: CourtixDatabase,
  now = Date.now()
): boolean {
  const before = db.locks.length;
  db.locks = db.locks.filter((l) => l.expiresAt > now);
  return db.locks.length !== before;
}

export type SlotStatus = "AVAILABLE" | "LOCKED" | "BOOKED";

export interface CourtSlotView {
  timeSlot: string;
  hour: number;
  status: SlotStatus;
  basePrice: number;
  discountAmount: number;
  finalPrice: number;
  isPeak: boolean;
  promoLabel: string | null;
  lockedByUserId?: string;
  lockExpiresAt?: number;
}

export interface CourtAvailabilityView {
  courtId: string;
  courtName: string;
  surface: string;
  isIndoor: boolean;
  slots: CourtSlotView[];
}

export function getVenueAvailability(
  db: CourtixDatabase,
  venue: Venue,
  date: string,
  now = Date.now()
): CourtAvailabilityView[] {
  const activeLocks = db.locks.filter((l) => l.expiresAt > now);
  const confirmedBookings = db.bookings.filter(
    (b) =>
      b.venueId === venue.id &&
      b.date === date &&
      b.status !== "CANCELLED"
  );

  const hours: number[] = [];
  for (let h = venue.openHour; h < venue.closeHour; h++) {
    hours.push(h);
  }

  return venue.courts.map((court) => {
    const slots: CourtSlotView[] = hours.map((hour) => {
      const timeSlot = `${String(hour).padStart(2, "0")}:00`;
      const pricing = calculateSlotPrice(venue, court, hour, db.promos);

      const isBooked = confirmedBookings.some(
        (b) => b.courtId === court.id && b.timeSlot === timeSlot
      );
      if (isBooked) {
        return {
          timeSlot,
          hour,
          status: "BOOKED",
          ...pricing,
        };
      }

      const key = buildSlotKey(court.id, date, timeSlot);
      const lock = activeLocks.find((l) => l.key === key);
      if (lock) {
        return {
          timeSlot,
          hour,
          status: "LOCKED",
          ...pricing,
          lockedByUserId: lock.userId,
          lockExpiresAt: lock.expiresAt,
        };
      }

      return {
        timeSlot,
        hour,
        status: "AVAILABLE",
        ...pricing,
      };
    });

    return {
      courtId: court.id,
      courtName: court.name,
      surface: court.surface,
      isIndoor: court.isIndoor,
      slots,
    };
  });
}

export async function acquireSlotLock(params: {
  venueId: string;
  courtId: string;
  date: string;
  timeSlot: string;
  userId: string;
}): Promise<
  | { ok: true; lock: SlotLock }
  | { ok: false; status: number; error: string }
> {
  return withLockMutex(() => {
    const now = Date.now();
    const db = getDb();
    pruneExpiredLocks(db, now);

    const venue = db.venues.find((v) => v.id === params.venueId);
    const court = venue?.courts.find((c) => c.id === params.courtId);
    if (!venue || !court) {
      return { ok: false, status: 404, error: "Venue atau lapangan tidak ditemukan" };
    }

    const hour = Number.parseInt(params.timeSlot.split(":")[0] || "-1", 10);
    if (
      Number.isNaN(hour) ||
      hour < venue.openHour ||
      hour >= venue.closeHour
    ) {
      return { ok: false, status: 400, error: "Slot jam di luar jam operasional" };
    }

    const alreadyBooked = db.bookings.some(
      (b) =>
        b.courtId === params.courtId &&
        b.date === params.date &&
        b.timeSlot === params.timeSlot &&
        b.status !== "CANCELLED"
    );
    if (alreadyBooked) {
      return {
        ok: false,
        status: 409,
        error: "Slot ini sudah terpesan oleh pemain lain.",
      };
    }

    const key = buildSlotKey(params.courtId, params.date, params.timeSlot);
    const existingLock = db.locks.find((l) => l.key === key && l.expiresAt > now);

    if (existingLock && existingLock.userId !== params.userId) {
      const remainingSec = Math.ceil((existingLock.expiresAt - now) / 1000);
      return {
        ok: false,
        status: 409,
        error: `Slot sedang dikunci oleh pemain lain (tersisa ${remainingSec} detik).`,
      };
    }

    if (existingLock && existingLock.userId === params.userId) {
      existingLock.expiresAt = now + LOCK_TTL_MS;
      saveDb(db);
      return { ok: true, lock: existingLock };
    }

    // Release any older active lock held by this same user on another slot so 1 checkout = 1 clean lock
    db.locks = db.locks.filter((l) => l.userId !== params.userId);

    const newLock: SlotLock = {
      key,
      venueId: params.venueId,
      courtId: params.courtId,
      date: params.date,
      timeSlot: params.timeSlot,
      userId: params.userId,
      expiresAt: now + LOCK_TTL_MS,
    };
    db.locks.push(newLock);
    saveDb(db);
    return { ok: true, lock: newLock };
  });
}

export async function releaseSlotLock(
  key: string,
  userId: string
): Promise<boolean> {
  return withLockMutex(() => {
    const db = getDb();
    const before = db.locks.length;
    db.locks = db.locks.filter(
      (l) => !(l.key === key && l.userId === userId)
    );
    if (db.locks.length !== before) {
      saveDb(db);
      return true;
    }
    return false;
  });
}
