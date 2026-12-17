import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  buildAiOperationalSummary,
  computeHourlyOccupancy,
} from "@/lib/analytics";
import { getDb } from "@/lib/db";
import {
  COMMISSION_RATE,
  calculateCommissionAndSettlement,
  calculateSlotPrice,
  calculateSplitBill,
  signWebhookPayload,
  verifyWebhookSignature,
} from "@/lib/pricing";
import {
  cleanupTestDatabaseFile,
  resetTestDatabase,
} from "../helpers/test-session";

describe("Unit Tests - Pricing, Split Bill, AI Dynamic Pricing & Webhook HMAC", () => {
  beforeEach(() => {
    resetTestDatabase();
  });

  afterEach(() => {
    cleanupTestDatabaseFile();
  });

  it("UT-01: menghitung komisi 5% dan net settlement 95% untuk booking ONLINE serta 0% komisi untuk WALK_IN_POS", () => {
    expect(COMMISSION_RATE).toBe(0.05);

    const online = calculateCommissionAndSettlement(200_000, "ONLINE");
    expect(online).toEqual({
      commissionAmount: 10_000,
      netSettlement: 190_000,
    });

    const walkInPos = calculateCommissionAndSettlement(200_000, "WALK_IN_POS");
    expect(walkInPos).toEqual({
      commissionAmount: 0,
      netSettlement: 200_000,
    });
  });

  it("UT-02: menghitung patungan Split Bill secara merata dan membulatkan ke atas untuk nominal ganjil", () => {
    const exactSplit = calculateSplitBill(160_000, 4);
    expect(exactSplit).toEqual({
      splitCount: 4,
      perPersonAmount: 40_000,
      totalAmount: 160_000,
    });

    const oddSplit = calculateSplitBill(100_000, 3);
    expect(oddSplit).toEqual({
      splitCount: 3,
      perPersonAmount: 33_334,
      totalAmount: 100_000,
    });
  });

  it("UT-03: menerapkan diskon AI Dynamic Pricing 20% hanya pada jam off-peak (10:00-15:00) dan mempertahankan tarif peak", () => {
    const db = getDb();
    const venue = db.venues.find((v) => v.id === "venue-1")!;
    const court = venue.courts.find((c) => c.id === "court-1a")!;

    // Sebelum promo diaktifkan
    const beforePromo = calculateSlotPrice(venue, court, 11, db.promos);
    expect(beforePromo).toEqual({
      basePrice: 85_000,
      discountAmount: 0,
      finalPrice: 85_000,
      isPeak: false,
      promoLabel: null,
    });

    // Aktifkan promo-1 (20% diskon pukul 10:00 - 15:00)
    const activePromos = db.promos.map((p) =>
      p.id === "promo-1" ? { ...p, active: true } : p
    );

    const offPeakPromo = calculateSlotPrice(venue, court, 11, activePromos);
    expect(offPeakPromo).toEqual({
      basePrice: 85_000,
      discountAmount: 17_000,
      finalPrice: 68_000,
      isPeak: false,
      promoLabel: "Promo Off-Peak Siang (Selasa-Kamis 10:00-15:00)",
    });

    // Jam 19:00 adalah Peak -> diskon off-peak tidak berlaku
    const peakPrice = calculateSlotPrice(venue, court, 19, activePromos);
    expect(peakPrice).toEqual({
      basePrice: 135_000,
      discountAmount: 0,
      finalPrice: 135_000,
      isPeak: true,
      promoLabel: null,
    });

    // Verifikasi analitik okupansi per jam & rekomendasi AI operasional
    const occupancy = computeHourlyOccupancy(db, "venue-1");
    expect(occupancy.some((p) => p.hour === 11 && p.tier === "Off-Peak")).toBe(
      true
    );
    expect(occupancy.some((p) => p.hour === 19 && p.tier === "Peak")).toBe(true);

    const insight = buildAiOperationalSummary(db, "venue-1");
    expect(insight.offPeakRecommendation).toMatch(/off-peak/i);
  });

  it("UT-04: memvalidasi tanda tangan HMAC-SHA256 webhook untuk payload asli vs payload/signature yang dimodifikasi", () => {
    const rawPayload = JSON.stringify({
      event: "PAYMENT_SUCCEEDED",
      bookingId: "bk-test-1",
      bookingCode: "CTX-TEST-001",
      amount: 135_000,
      paymentMethod: "QRIS",
      paidAt: "2026-12-17T10:00:00.000Z",
    });

    const validSignature = signWebhookPayload(rawPayload);
    expect(validSignature).toMatch(/^[a-f0-9]{64}$/);
    expect(verifyWebhookSignature(rawPayload, validSignature)).toBe(true);

    // Payload dimanipulasi nominalnya
    const tamperedPayload = rawPayload.replace("135000", "1000");
    expect(verifyWebhookSignature(tamperedPayload, validSignature)).toBe(false);

    // Signature palsu / kosong
    expect(verifyWebhookSignature(rawPayload, "0".repeat(64))).toBe(false);
    expect(verifyWebhookSignature(rawPayload, "invalid-short-sig")).toBe(false);
    expect(verifyWebhookSignature(rawPayload, null)).toBe(false);
  });
});
