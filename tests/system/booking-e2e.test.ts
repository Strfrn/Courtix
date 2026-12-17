import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST as aiSearchPost } from "@/app/api/ai/search/route";
import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as checkoutPost } from "@/app/api/bookings/checkout/route";
import { POST as lockPost } from "@/app/api/bookings/lock/route";
import { POST as mitraAiPost } from "@/app/api/mitra/ai/route";
import { GET as mitraFinanceGet } from "@/app/api/mitra/finance/route";
import { GET as mitraOverviewGet } from "@/app/api/mitra/overview/route";
import { POST as mitraPosPost } from "@/app/api/mitra/pos/route";
import { GET as availabilityGet } from "@/app/api/venues/[id]/availability/route";
import { POST as webhookPost } from "@/app/api/webhooks/payment/route";
import {
  applyResponseCookies,
  cleanupTestDatabaseFile,
  createJsonRequest,
  createRawRequest,
  getFutureDateString,
  resetTestDatabase,
} from "../helpers/test-session";

describe("System Tests - End-to-End Courtix Flows", () => {
  beforeEach(() => {
    resetTestDatabase();
  });

  afterEach(() => {
    cleanupTestDatabaseFile();
  });

  it("ST-01: alur lengkap login pemain -> AI search -> lock slot -> checkout split bill -> webhook HMAC -> e-ticket -> sinkronisasi settlement mitra", async () => {
    const testDate = getFutureDateString(6);

    // 1. Login Owner untuk catat baseline keuangan venue-1
    const ownerLoginRes1 = await loginPost(
      createJsonRequest("/api/auth/login", "POST", {
        email: "owner@courtix.id",
        password: "courtix123",
      })
    );
    expect(ownerLoginRes1.status).toBe(200);
    applyResponseCookies(ownerLoginRes1);

    const baselineRes = await mitraFinanceGet();
    expect(baselineRes.status).toBe(200);
    const baseline = await baselineRes.json();

    // 2. Login Pemain lewat endpoint auth
    const playerLoginRes = await loginPost(
      createJsonRequest("/api/auth/login", "POST", {
        email: "pemain@courtix.id",
        password: "courtix123",
      })
    );
    expect(playerLoginRes.status).toBe(200);
    const playerLoginData = await playerLoginRes.json();
    expect(playerLoginData.redirectTo).toBe("/explore");
    applyResponseCookies(playerLoginRes);

    // 3. Pemain mencari slot lewat AI Search
    const aiRes = await aiSearchPost(
      createJsonRequest("/api/ai/search", "POST", {
        query: `cari bulu tangkis Jakarta Pusat ${testDate} malam dibawah 150rb`,
      })
    );
    expect(aiRes.status).toBe(200);
    const aiData = await aiRes.json();
    const chosenSlot = aiData.recommendations.find(
      (r: { venueId: string; courtId: string; timeSlot: string }) =>
        r.venueId === "venue-1" &&
        r.courtId === "court-1a" &&
        r.timeSlot === "19:00"
    );
    expect(chosenSlot).toBeDefined();
    expect(chosenSlot.finalPrice).toBe(135_000);

    // 4. Pemain mengunci slot
    const lockRes = await lockPost(
      createJsonRequest("/api/bookings/lock", "POST", {
        venueId: chosenSlot.venueId,
        courtId: chosenSlot.courtId,
        date: testDate,
        timeSlot: chosenSlot.timeSlot,
      })
    );
    expect(lockRes.status).toBe(201);

    // 5. Checkout Split Bill 4 orang via QRIS
    const checkoutRes = await checkoutPost(
      createJsonRequest("/api/bookings/checkout", "POST", {
        venueId: chosenSlot.venueId,
        courtId: chosenSlot.courtId,
        date: testDate,
        timeSlot: chosenSlot.timeSlot,
        paymentMethod: "QRIS",
        splitCount: 4,
      })
    );
    expect(checkoutRes.status).toBe(201);
    const checkoutData = await checkoutRes.json();
    expect(checkoutData.booking.status).toBe("PENDING_PAYMENT");
    expect(checkoutData.splitInfo).toEqual({
      splitCount: 4,
      perPersonAmount: 33_750,
      totalAmount: 135_000,
    });

    // 6. Simulator Webhook HMAC-SHA256 menerbitkan E-Ticket (CONFIRMED)
    const webhookRes = await webhookPost(
      createRawRequest(
        "/api/webhooks/payment",
        checkoutData.simulatedWebhookRaw,
        { "x-courtix-signature": checkoutData.simulatedSignature }
      )
    );
    expect(webhookRes.status).toBe(200);
    const webhookData = await webhookRes.json();
    expect(webhookData.verified).toBe(true);
    expect(webhookData.booking.status).toBe("CONFIRMED");
    expect(webhookData.booking.bookingCode).toMatch(/^CTX-/);
    expect(webhookData.booking.commissionAmount).toBe(6_750);
    expect(webhookData.booking.netSettlement).toBe(128_250);

    // 7. Jadwal ketersediaan langsung berubah menjadi BOOKED
    const availRes = await availabilityGet(
      createJsonRequest(
        `/api/venues/venue-1/availability?date=${testDate}`,
        "GET"
      ),
      { params: Promise.resolve({ id: "venue-1" }) }
    );
    expect(availRes.status).toBe(200);
    const availData = await availRes.json();
    const court1a = availData.courts.find(
      (c: { courtId: string }) => c.courtId === "court-1a"
    );
    const bookedSlot = court1a.slots.find(
      (s: { timeSlot: string }) => s.timeSlot === "19:00"
    );
    expect(bookedSlot.status).toBe("BOOKED");

    // 8. Owner memeriksa sinkronisasi dashboard & saldo settlement mitra
    const ownerLoginRes2 = await loginPost(
      createJsonRequest("/api/auth/login", "POST", {
        email: "owner@courtix.id",
        password: "courtix123",
      })
    );
    applyResponseCookies(ownerLoginRes2);

    const updatedFinanceRes = await mitraFinanceGet();
    expect(updatedFinanceRes.status).toBe(200);
    const updatedFinance = await updatedFinanceRes.json();

    expect(updatedFinance.grossRevenue).toBe(baseline.grossRevenue + 135_000);
    expect(updatedFinance.totalCommission).toBe(
      baseline.totalCommission + 6_750
    );
    expect(updatedFinance.netSettlement).toBe(baseline.netSettlement + 128_250);
    expect(updatedFinance.transactions.length).toBe(
      baseline.transactions.length + 1
    );

    const overviewRes = await mitraOverviewGet();
    expect(overviewRes.status).toBe(200);
    const overviewData = await overviewRes.json();
    expect(overviewData.totalBookingsCount).toBe(
      baseline.transactions.length + 1
    );
  });

  it("ST-02: sinkronisasi mitra-ke-pemain saat Owner mengaktifkan Promo AI 20% dan Kasir mencatat Walk-in POS", async () => {
    const testDate = getFutureDateString(7);

    // 1. Owner mengaktifkan Promo AI Off-Peak 20% (10:00 - 15:00)
    const ownerLoginRes = await loginPost(
      createJsonRequest("/api/auth/login", "POST", {
        email: "owner@courtix.id",
        password: "courtix123",
      })
    );
    expect(ownerLoginRes.status).toBe(200);
    applyResponseCookies(ownerLoginRes);

    const promoRes = await mitraAiPost(
      createJsonRequest("/api/mitra/ai", "POST", {
        promoId: "promo-1",
        active: true,
      })
    );
    expect(promoRes.status).toBe(200);
    const promoData = await promoRes.json();
    expect(promoData.promo.active).toBe(true);

    // 2. Kasir mencatat penyewa Walk-in POS pada jam 11:00
    const cashierLoginRes = await loginPost(
      createJsonRequest("/api/auth/login", "POST", {
        email: "kasir@courtix.id",
        password: "courtix123",
      })
    );
    expect(cashierLoginRes.status).toBe(200);
    applyResponseCookies(cashierLoginRes);

    const posRes = await mitraPosPost(
      createJsonRequest("/api/mitra/pos", "POST", {
        courtId: "court-1a",
        date: testDate,
        timeSlot: "11:00",
        customerName: "Walk-in Pak Hendra",
        paymentMethod: "CASH",
      })
    );
    expect(posRes.status).toBe(201);
    const posData = await posRes.json();
    expect(posData.booking.channel).toBe("WALK_IN_POS");
    expect(posData.booking.commissionAmount).toBe(0);
    expect(posData.booking.finalPrice).toBe(68_000);

    // 3. Halaman ketersediaan sisi pemain langsung merefleksikan slot 11:00 BOOKED & slot 12:00 diskon 20%
    const availRes = await availabilityGet(
      createJsonRequest(
        `/api/venues/venue-1/availability?date=${testDate}`,
        "GET"
      ),
      { params: Promise.resolve({ id: "venue-1" }) }
    );
    expect(availRes.status).toBe(200);
    const availData = await availRes.json();
    const court1a = availData.courts.find(
      (c: { courtId: string }) => c.courtId === "court-1a"
    );

    const slot11 = court1a.slots.find(
      (s: { timeSlot: string }) => s.timeSlot === "11:00"
    );
    expect(slot11.status).toBe("BOOKED");
    expect(slot11.finalPrice).toBe(68_000);

    const slot12 = court1a.slots.find(
      (s: { timeSlot: string }) => s.timeSlot === "12:00"
    );
    expect(slot12.status).toBe("AVAILABLE");
    expect(slot12.basePrice).toBe(85_000);
    expect(slot12.discountAmount).toBe(17_000);
    expect(slot12.finalPrice).toBe(68_000);
  });
});
