import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST as aiSearchPost } from "@/app/api/ai/search/route";
import { POST as checkoutPost } from "@/app/api/bookings/checkout/route";
import { POST as lockPost } from "@/app/api/bookings/lock/route";
import { GET as mitraAiGet } from "@/app/api/mitra/ai/route";
import { GET as mitraFinanceExportGet } from "@/app/api/mitra/finance/export/route";
import { GET as mitraFinanceGet } from "@/app/api/mitra/finance/route";
import { GET as mitraOverviewGet } from "@/app/api/mitra/overview/route";
import { POST as webhookPost } from "@/app/api/webhooks/payment/route";
import { signToken } from "@/lib/jwt";
import type { SafeUser } from "@/types/courtix";
import {
  cleanupTestDatabaseFile,
  createJsonRequest,
  createRawRequest,
  getFutureDateString,
  loginAsUser,
  queueSessionTokens,
  resetTestDatabase,
} from "../helpers/test-session";

const PLAYER_1: SafeUser = {
  id: "user-player-1",
  email: "pemain@courtix.id",
  name: "Andi Pratama",
  role: "PLAYER",
};

const PLAYER_2: SafeUser = {
  id: "user-player-2",
  email: "pemain2@courtix.id",
  name: "Citra Lestari",
  role: "PLAYER",
};

const CASHIER_1: SafeUser = {
  id: "user-cashier-1",
  email: "kasir@courtix.id",
  name: "Rina Wati",
  role: "CASHIER",
  venueId: "venue-1",
};

const OWNER_1: SafeUser = {
  id: "user-owner-1",
  email: "owner@courtix.id",
  name: "Budi Santoso",
  role: "VENUE_OWNER",
  venueId: "venue-1",
};

describe("Integration Tests - Concurrency Lock, RBAC, HMAC Webhook & AI Grounding", () => {
  beforeEach(() => {
    resetTestDatabase();
  });

  afterEach(() => {
    cleanupTestDatabaseFile();
  });

  it("IT-01: menolak double booking pada 2 request lock paralel di slot identik (1x 201 Created, 1x 409 Conflict)", async () => {
    const testDate = getFutureDateString(3);
    const token1 = await signToken(PLAYER_1);
    const token2 = await signToken(PLAYER_2);
    queueSessionTokens([token1, token2]);

    const payload = {
      venueId: "venue-1",
      courtId: "court-1a",
      date: testDate,
      timeSlot: "18:00",
    };

    const [res1, res2] = await Promise.all([
      lockPost(createJsonRequest("/api/bookings/lock", "POST", payload)),
      lockPost(createJsonRequest("/api/bookings/lock", "POST", payload)),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const conflictBody =
      res1.status === 409 ? await res1.json() : await res2.json();
    expect(conflictBody.error).toMatch(/dikunci|terpesan/i);
  });

  it("IT-02: mengisolasi RBAC sehingga CASHIER mendapat HTTP 403 di endpoint keuangan/AI sedangkan VENUE_OWNER mendapat HTTP 200", async () => {
    // 1. Login sebagai CASHIER
    await loginAsUser(CASHIER_1);

    const cashierFinanceRes = await mitraFinanceGet();
    expect(cashierFinanceRes.status).toBe(403);

    const cashierExportRes = await mitraFinanceExportGet();
    expect(cashierExportRes.status).toBe(403);

    const cashierAiRes = await mitraAiGet();
    expect(cashierAiRes.status).toBe(403);

    const cashierOverviewRes = await mitraOverviewGet();
    expect(cashierOverviewRes.status).toBe(200);
    const cashierOverview = await cashierOverviewRes.json();
    expect(cashierOverview.financialSummary).toBeNull();

    // 2. Beralih ke VENUE_OWNER
    await loginAsUser(OWNER_1);

    const ownerFinanceRes = await mitraFinanceGet();
    expect(ownerFinanceRes.status).toBe(200);
    const ownerFinance = await ownerFinanceRes.json();
    expect(ownerFinance.grossRevenue).toBeGreaterThan(0);
    expect(ownerFinance.netSettlement).toBeGreaterThan(0);

    const ownerExportRes = await mitraFinanceExportGet();
    expect(ownerExportRes.status).toBe(200);
    expect(ownerExportRes.headers.get("content-type")).toContain("text/csv");
  });

  it("IT-03: menolak webhook pembayaran bertanda tangan HMAC palsu dengan HTTP 401 dan menerima HMAC valid (CONFIRMED)", async () => {
    const testDate = getFutureDateString(4);
    await loginAsUser(PLAYER_1);

    const lockRes = await lockPost(
      createJsonRequest("/api/bookings/lock", "POST", {
        venueId: "venue-1",
        courtId: "court-1a",
        date: testDate,
        timeSlot: "19:00",
      })
    );
    expect(lockRes.status).toBe(201);

    const checkoutRes = await checkoutPost(
      createJsonRequest("/api/bookings/checkout", "POST", {
        venueId: "venue-1",
        courtId: "court-1a",
        date: testDate,
        timeSlot: "19:00",
        paymentMethod: "QRIS",
        splitCount: 1,
      })
    );
    expect(checkoutRes.status).toBe(201);
    const checkoutData = await checkoutRes.json();

    // Signature palsu harus ditolak 401 Unauthorized
    const invalidWebhookRes = await webhookPost(
      createRawRequest(
        "/api/webhooks/payment",
        checkoutData.simulatedWebhookRaw,
        { "x-courtix-signature": "deadbeef".repeat(8) }
      )
    );
    expect(invalidWebhookRes.status).toBe(401);

    // Signature HMAC-SHA256 valid harus diterima 200 & status berubah CONFIRMED
    const validWebhookRes = await webhookPost(
      createRawRequest(
        "/api/webhooks/payment",
        checkoutData.simulatedWebhookRaw,
        { "x-courtix-signature": checkoutData.simulatedSignature }
      )
    );
    expect(validWebhookRes.status).toBe(200);
    const webhookBody = await validWebhookRes.json();
    expect(webhookBody.verified).toBe(true);
    expect(webhookBody.booking.status).toBe("CONFIRMED");
  });

  it("IT-04: grounding AI Search hanya merekomendasikan slot yang benar-benar AVAILABLE pada database real-time", async () => {
    const testDate = getFutureDateString(5);
    const query = `cari padel Jakarta Selatan ${testDate} malam dibawah 180rb`;

    const initialRes = await aiSearchPost(
      createJsonRequest("/api/ai/search", "POST", { query })
    );
    expect(initialRes.status).toBe(200);
    const initialBody = await initialRes.json();

    expect(initialBody.recommendations.length).toBeGreaterThan(0);
    for (const rec of initialBody.recommendations) {
      expect(rec.sport).toBe("Padel");
      expect(rec.district).toBe("Jakarta Selatan");
      expect(rec.finalPrice).toBeLessThanOrEqual(180_000);
    }

    const targetSlot = initialBody.recommendations.find(
      (r: { courtId: string; timeSlot: string }) =>
        r.courtId === "court-2c" && r.timeSlot === "19:00"
    );
    expect(targetSlot).toBeDefined();

    // Kunci slot court-2c pukul 19:00 oleh pemain -> AI Search berikutnya tidak boleh menampilkannya
    await loginAsUser(PLAYER_1);
    const lockRes = await lockPost(
      createJsonRequest("/api/bookings/lock", "POST", {
        venueId: "venue-2",
        courtId: "court-2c",
        date: testDate,
        timeSlot: "19:00",
      })
    );
    expect(lockRes.status).toBe(201);

    const afterLockRes = await aiSearchPost(
      createJsonRequest("/api/ai/search", "POST", { query })
    );
    expect(afterLockRes.status).toBe(200);
    const afterLockBody = await afterLockRes.json();

    const leaked = afterLockBody.recommendations.find(
      (r: { courtId: string; timeSlot: string }) =>
        r.courtId === "court-2c" && r.timeSlot === "19:00"
    );
    expect(leaked).toBeUndefined();
  });
});
