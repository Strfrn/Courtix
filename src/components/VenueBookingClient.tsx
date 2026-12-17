"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Lock,
  CheckCircle2,
  Users,
  CreditCard,
  ShieldCheck,
  RefreshCw,
  MapPin,
  AlertCircle,
} from "lucide-react";
import type { Booking, PaymentMethod, SafeUser, Venue } from "@/types/courtix";
import type { CourtAvailabilityView, CourtSlotView } from "@/lib/locks";
import { formatRupiah } from "@/lib/format";
import { QrCodeSvg } from "./QrCodeSvg";

interface CheckoutPendingState {
  booking: Booking;
  simulatedWebhookRaw: string;
  simulatedSignature: string;
  perPersonAmount: number;
}

export function VenueBookingClient({
  venue,
  initialDate,
  initialCourts,
  user,
  preselectCourtId,
  preselectSlot,
}: {
  venue: Venue;
  initialDate: string;
  initialCourts: CourtAvailabilityView[];
  user: SafeUser | null;
  preselectCourtId?: string;
  preselectSlot?: string;
}) {
  const [date, setDate] = useState(initialDate);
  const [courts, setCourts] = useState<CourtAvailabilityView[]>(initialCourts);
  const [loadingAvail, setLoadingAvail] = useState(false);

  const [selectedCourt, setSelectedCourt] = useState<CourtAvailabilityView | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<CourtSlotView | null>(null);
  const [lockExpiresAt, setLockExpiresAt] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  const [splitEnabled, setSplitEnabled] = useState(false);
  const [splitCount, setSplitCount] = useState(4);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("QRIS");

  const [pendingCheckout, setPendingCheckout] =
    useState<CheckoutPendingState | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAvailability = useCallback(
    async (targetDate: string) => {
      setLoadingAvail(true);
      try {
        const res = await fetch(
          `/api/venues/${venue.id}/availability?date=${encodeURIComponent(
            targetDate
          )}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (res.ok && data.courts) {
          setCourts(data.courts);
        }
      } finally {
        setLoadingAvail(false);
      }
    },
    [venue.id]
  );

  // Countdown timer for active 10-minute concurrency lock
  useEffect(() => {
    if (!lockExpiresAt) {
      setSecondsLeft(0);
      return;
    }
    const update = () => {
      const diff = Math.max(0, Math.floor((lockExpiresAt - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff === 0) {
        setLockExpiresAt(null);
        setSelectedSlot(null);
        setSelectedCourt(null);
        setPendingCheckout(null);
        fetchAvailability(date);
      }
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [lockExpiresAt, date, fetchAvailability]);

  async function handleSelectSlot(
    court: CourtAvailabilityView,
    slot: CourtSlotView
  ) {
    setError(null);
    setConfirmedBooking(null);
    setPendingCheckout(null);

    if (!user) {
      setError("Silakan masuk terlebih dahulu melalui halaman Login untuk mengunci slot.");
      return;
    }

    if (slot.status === "BOOKED") return;
    if (slot.status === "LOCKED" && slot.lockedByUserId !== user.id) {
      setError("Slot sedang dikunci oleh pemain lain. Silakan pilih jam atau lapangan lain.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/bookings/lock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venueId: venue.id,
          courtId: court.courtId,
          date,
          timeSlot: slot.timeSlot,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengunci slot");
        await fetchAvailability(date);
        return;
      }

      setSelectedCourt(court);
      setSelectedSlot(slot);
      setLockExpiresAt(data.lock.expiresAt);
      await fetchAvailability(date);
    } catch {
      setError("Gagal menghubungi server untuk penguncian slot.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReleaseLock() {
    if (!selectedCourt || !selectedSlot) return;
    setBusy(true);
    try {
      await fetch("/api/bookings/lock", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courtId: selectedCourt.courtId,
          date,
          timeSlot: selectedSlot.timeSlot,
        }),
      });
      setLockExpiresAt(null);
      setSelectedCourt(null);
      setSelectedSlot(null);
      setPendingCheckout(null);
      await fetchAvailability(date);
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateCheckout() {
    if (!selectedCourt || !selectedSlot) return;
    setError(null);
    setBusy(true);
    try {
      const count = splitEnabled ? splitCount : 1;
      const res = await fetch("/api/bookings/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venueId: venue.id,
          courtId: selectedCourt.courtId,
          date,
          timeSlot: selectedSlot.timeSlot,
          paymentMethod,
          splitCount: count,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat checkout");
        return;
      }
      setPendingCheckout({
        booking: data.booking,
        simulatedWebhookRaw: data.simulatedWebhookRaw,
        simulatedSignature: data.simulatedSignature,
        perPersonAmount: data.splitInfo.perPersonAmount,
      });
    } catch {
      setError("Gagal menghubungi endpoint checkout.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSimulateWebhookPayment() {
    if (!pendingCheckout) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/webhooks/payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-courtix-signature": pendingCheckout.simulatedSignature,
        },
        body: pendingCheckout.simulatedWebhookRaw,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verifikasi webhook pembayaran gagal");
        return;
      }
      setConfirmedBooking(data.booking);
      setPendingCheckout(null);
      setLockExpiresAt(null);
      setSelectedCourt(null);
      setSelectedSlot(null);
      await fetchAvailability(date);
    } catch {
      setError("Gagal memanggil webhook pembayaran.");
    } finally {
      setBusy(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="space-y-6">
      {/* Header & Back link */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1B365D]"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Katalog Venue
        </Link>

        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-[#2563EB]" />
          <input
            type="date"
            value={date}
            onChange={(e) => {
              const nextDate = e.target.value;
              setDate(nextDate);
              setSelectedCourt(null);
              setSelectedSlot(null);
              setLockExpiresAt(null);
              setPendingCheckout(null);
              fetchAvailability(nextDate);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#1B365D]"
          />
          <button
            type="button"
            onClick={() => fetchAvailability(date)}
            disabled={loadingAvail}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingAvail ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Venue Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2563EB]">
              {venue.sport}
            </span>
            <h1 className="mt-2.5 text-xl font-bold text-[#1B365D] sm:text-2xl">
              {venue.name}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-[#0F766E]" />
              {venue.address}, {venue.district}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-slate-700 ring-1 ring-slate-200">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Tersedia
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-amber-800 ring-1 ring-amber-200">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              Terkunci (10 mnt)
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-slate-500 ring-1 ring-slate-200">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
              Terpesan
            </span>
          </div>
        </div>
      </div>

      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-xs text-[#1B365D]">
          <span>
            Untuk mengunci slot dan melakukan pembayaran, silakan masuk dengan akun demo Pemain terlebih dahulu.
          </span>
          <Link
            href="/login"
            className="rounded-xl bg-[#2563EB] px-4 py-2 font-bold text-white hover:bg-blue-700"
          >
            Masuk Sekarang
          </Link>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Confirmed E-Ticket */}
      {confirmedBooking && (
        <div className="rounded-2xl border-2 border-[#0F766E] bg-white p-6 shadow-md">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
                <CheckCircle2 className="h-4 w-4" />
                Pembayaran Terverifikasi (Webhook HMAC-SHA256)
              </div>
              <h2 className="mt-2.5 text-lg font-extrabold text-[#1B365D]">
                E-Ticket Courtix: {confirmedBooking.bookingCode}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {confirmedBooking.venueName} — {confirmedBooking.courtName}
              </p>
              <p className="mt-1 text-xs font-semibold text-[#1B365D]">
                Jadwal: {confirmedBooking.date} pukul {confirmedBooking.timeSlot} WIB
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-600">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1">
                  Total Bayar: <strong>{formatRupiah(confirmedBooking.finalPrice)}</strong>
                </span>
                <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[#2563EB]">
                  Komisi Courtix (5%):{" "}
                  <strong>{formatRupiah(confirmedBooking.commissionAmount)}</strong>
                </span>
                <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-[#0F766E]">
                  Settlement Mitra:{" "}
                  <strong>{formatRupiah(confirmedBooking.netSettlement)}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-col items-center">
              <QrCodeSvg value={confirmedBooking.bookingCode} size={136} />
              <span className="mt-1.5 font-mono text-[11px] font-bold text-[#1B365D]">
                {confirmedBooking.bookingCode}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Main Grid + Checkout Sidebar */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Real-time Slot Grid */}
        <div className="space-y-4 lg:col-span-2">
          {courts.map((court) => (
            <div
              key={court.courtId}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#1B365D]">
                    {court.courtName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {court.surface} • {court.isIndoor ? "Indoor" : "Outdoor"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                {court.slots.map((slot) => {
                  const isMySelection =
                    selectedCourt?.courtId === court.courtId &&
                    selectedSlot?.timeSlot === slot.timeSlot;
                  const isLockedByMe =
                    slot.status === "LOCKED" &&
                    user &&
                    slot.lockedByUserId === user.id;
                  const isPreselected =
                    preselectCourtId === court.courtId &&
                    preselectSlot === slot.timeSlot;

                  let btnStyle =
                    "border-emerald-200 bg-emerald-50/40 text-[#1B365D] hover:border-[#2563EB] hover:bg-blue-50";
                  let statusText = "Tersedia";

                  if (slot.status === "BOOKED") {
                    btnStyle =
                      "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400";
                    statusText = "Terpesan";
                  } else if (slot.status === "LOCKED" && !isLockedByMe) {
                    btnStyle =
                      "cursor-not-allowed border-amber-300 bg-amber-50 text-amber-800";
                    statusText = "Terkunci";
                  } else if (isMySelection || isLockedByMe) {
                    btnStyle =
                      "border-[#2563EB] bg-blue-50 text-[#1B365D] ring-2 ring-[#2563EB]";
                    statusText = "Dikunci Anda";
                  } else if (isPreselected) {
                    btnStyle =
                      "border-[#0F766E] bg-teal-50 text-[#1B365D] ring-2 ring-[#0F766E]";
                    statusText = "Rekomendasi AI";
                  }

                  return (
                    <button
                      key={slot.timeSlot}
                      type="button"
                      disabled={busy || slot.status === "BOOKED"}
                      onClick={() => handleSelectSlot(court, slot)}
                      className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition ${btnStyle}`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="text-xs font-extrabold">
                          {slot.timeSlot}
                        </span>
                        {slot.status === "LOCKED" && (
                          <Lock className="h-3 w-3 text-amber-600" />
                        )}
                      </div>
                      <span className="mt-1 text-[11px] font-bold">
                        {formatRupiah(slot.finalPrice)}
                      </span>
                      {slot.discountAmount > 0 && (
                        <span className="text-[9px] font-semibold text-[#0F766E]">
                          Promo Off-Peak
                        </span>
                      )}
                      <span className="mt-1 text-[10px] opacity-80">
                        {statusText}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Checkout & Split Bill Panel */}
        <div className="space-y-4">
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-[#1B365D]">
              Ringkasan Booking & Checkout
            </h2>

            {!selectedCourt || !selectedSlot ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-xs text-slate-500">
                <Clock className="mx-auto mb-2 h-7 w-7 text-slate-400" />
                Pilih salah satu slot jam yang tersedia di samping untuk mengaktifkan kunci slot 10 menit (anti double-booking).
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {/* Active Lock Countdown */}
                {lockExpiresAt && (
                  <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                    <div className="flex items-center gap-2 font-semibold">
                      <Lock className="h-4 w-4 text-amber-700" />
                      <span>Slot Dikunci: {mm}:{ss}</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleReleaseLock}
                      disabled={busy}
                      className="font-bold text-amber-800 underline hover:text-amber-950"
                    >
                      Batal
                    </button>
                  </div>
                )}

                <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
                  <p className="font-bold text-[#1B365D]">{selectedCourt.courtName}</p>
                  <p className="mt-0.5 text-slate-600">
                    {date} • Pukul {selectedSlot.timeSlot} WIB
                  </p>
                  <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-2">
                    <span className="text-slate-600">Total Tarif Lapangan</span>
                    <span className="text-sm font-extrabold text-[#1B365D]">
                      {formatRupiah(selectedSlot.finalPrice)}
                    </span>
                  </div>
                </div>

                {/* Split Bill Toggle */}
                <div className="rounded-xl border border-slate-200 p-3.5">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs font-bold text-[#1B365D]">
                      <Users className="h-4 w-4 text-[#0F766E]" />
                      Patungan (Split Bill)
                    </label>
                    <input
                      type="checkbox"
                      checked={splitEnabled}
                      onChange={(e) => setSplitEnabled(e.target.checked)}
                      className="h-4 w-4 accent-[#0F766E]"
                    />
                  </div>
                  {splitEnabled && (
                    <div className="mt-3 space-y-2 border-t border-slate-100 pt-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600">Jumlah Pemain</span>
                        <select
                          value={splitCount}
                          onChange={(e) => setSplitCount(Number(e.target.value))}
                          className="rounded-lg border border-slate-300 px-2 py-1 font-semibold"
                        >
                          {[2, 4, 6, 8, 10, 12, 14].map((n) => (
                            <option key={n} value={n}>
                              {n} Orang
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-center justify-between font-bold text-[#0F766E]">
                        <span>Iuran per Orang</span>
                        <span>
                          {formatRupiah(
                            Math.ceil(selectedSlot.finalPrice / splitCount)
                          )}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Payment Method */}
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#1B365D]">
                    <CreditCard className="h-4 w-4 text-[#2563EB]" />
                    Metode Pembayaran
                  </label>
                  <div className="grid grid-cols-3 gap-2 text-[11px] font-semibold">
                    {(["QRIS", "VIRTUAL_ACCOUNT", "E_WALLET"] as const).map(
                      (m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPaymentMethod(m)}
                          className={`rounded-xl border py-2 transition ${
                            paymentMethod === m
                              ? "border-[#2563EB] bg-blue-50 text-[#2563EB]"
                              : "border-slate-200 bg-white text-slate-600"
                          }`}
                        >
                          {m === "VIRTUAL_ACCOUNT" ? "VA Bank" : m === "E_WALLET" ? "E-Wallet" : "QRIS"}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {!pendingCheckout ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleCreateCheckout}
                    className="w-full rounded-xl bg-[#2563EB] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
                  >
                    {busy ? "Menyiapkan Tagihan..." : "Lanjut ke Pembayaran"}
                  </button>
                ) : (
                  <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/60 p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#1B365D]">
                        Simulator {pendingCheckout.booking.paymentMethod}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[#2563EB]">
                        {pendingCheckout.booking.bookingCode}
                      </span>
                    </div>

                    <div className="flex justify-center">
                      <QrCodeSvg
                        value={`PAY-${pendingCheckout.booking.bookingCode}`}
                        size={112}
                      />
                    </div>

                    <p className="text-center text-[11px] text-slate-600">
                      Tagihan:{" "}
                      <strong className="text-[#1B365D]">
                        {formatRupiah(pendingCheckout.booking.finalPrice)}
                      </strong>
                      {splitEnabled &&
                        ` (${formatRupiah(pendingCheckout.perPersonAmount)}/org)`}
                    </p>

                    <div className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[10px] text-slate-500">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                      <span className="truncate font-mono">
                        HMAC: {pendingCheckout.simulatedSignature.slice(0, 24)}...
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSimulateWebhookPayment}
                      className="w-full rounded-xl bg-[#0F766E] py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-60"
                    >
                      {busy
                        ? "Memverifikasi Webhook..."
                        : "Simulasikan Pembayaran Berhasil"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
