import crypto from "crypto";
import type {
  BookingChannel,
  Court,
  PromoRule,
  Venue,
} from "@/types/courtix";

export const COMMISSION_RATE = 0.05;

function getHmacSecret(): string {
  return (
    process.env.WEBHOOK_HMAC_SECRET || "courtix-hmac-secret-change-in-production"
  );
}

export interface SlotPriceResult {
  basePrice: number;
  discountAmount: number;
  finalPrice: number;
  isPeak: boolean;
  promoLabel: string | null;
}

export function calculateSlotPrice(
  venue: Venue,
  court: Court,
  hour: number,
  promos: PromoRule[]
): SlotPriceResult {
  const isPeak = hour >= venue.peakStartHour;
  const basePrice = isPeak ? court.peakPrice : court.offPeakPrice;

  const activePromo = promos.find(
    (p) =>
      p.active &&
      p.venueId === venue.id &&
      hour >= p.startHour &&
      hour < p.endHour
  );

  const discountAmount = activePromo
    ? Math.round((basePrice * activePromo.discountPercent) / 100)
    : 0;

  return {
    basePrice,
    discountAmount,
    finalPrice: Math.max(0, basePrice - discountAmount),
    isPeak,
    promoLabel: activePromo ? activePromo.label : null,
  };
}

export function calculateCommissionAndSettlement(
  finalPrice: number,
  channel: BookingChannel
): { commissionAmount: number; netSettlement: number } {
  if (channel === "WALK_IN_POS") {
    return {
      commissionAmount: 0,
      netSettlement: finalPrice,
    };
  }
  const commissionAmount = Math.round(finalPrice * COMMISSION_RATE);
  return {
    commissionAmount,
    netSettlement: finalPrice - commissionAmount,
  };
}

export function calculateSplitBill(
  finalPrice: number,
  splitCount: number
): { splitCount: number; perPersonAmount: number; totalAmount: number } {
  const safeCount = Math.max(1, Math.min(20, Math.floor(splitCount)));
  const perPersonAmount = Math.ceil(finalPrice / safeCount);
  return {
    splitCount: safeCount,
    perPersonAmount,
    totalAmount: finalPrice,
  };
}

export function signWebhookPayload(rawBody: string): string {
  return crypto
    .createHmac("sha256", getHmacSecret())
    .update(rawBody, "utf8")
    .digest("hex");
}

export function verifyWebhookSignature(
  rawBody: string,
  signatureHex: string | null | undefined
): boolean {
  if (!signatureHex || !/^[a-f0-9]+$/i.test(signatureHex)) {
    return false;
  }
  const expected = signWebhookPayload(rawBody);
  const sigBuf = Buffer.from(signatureHex.toLowerCase(), "utf8");
  const expBuf = Buffer.from(expected.toLowerCase(), "utf8");
  if (sigBuf.length !== expBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(sigBuf, expBuf);
}
