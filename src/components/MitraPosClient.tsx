"use client";

import { useState, useCallback } from "react";
import {
  ClipboardList,
  Calendar,
  RefreshCw,
  CheckCircle2,
  Lock,
  UserPlus,
  AlertCircle,
} from "lucide-react";
import type { Booking, Venue } from "@/types/courtix";
import type { CourtAvailabilityView, CourtSlotView } from "@/lib/locks";
import { formatRupiah } from "@/lib/format";

export function MitraPosClient({
  venue,
  initialDate,
  initialCourts,
  initialBookings,
}: {
  venue: Venue;
  initialDate: string;
  initialCourts: CourtAvailabilityView[];
  initialBookings: Booking[];
}) {
  const [date, setDate] = useState(initialDate);
  const [courts, setCourts] = useState<CourtAvailabilityView[]>(initialCourts);
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);

  const [selectedCourtId, setSelectedCourtId] = useState<string>(
    initialCourts[0]?.courtId || ""
  );
  const [selectedSlot, setSelectedSlot] = useState<CourtSlotView | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "QRIS">("CASH");

  const [loadingGrid, setLoadingGrid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const refreshGrid = useCallback(
    async (targetDate: string) => {
      setLoadingGrid(true);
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
        setLoadingGrid(false);
      }
    },
    [venue.id]
  );

  async function handleSubmitPos(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourtId || !selectedSlot) return;
    setError(null);
    setSuccessMsg(null);
    setBusy(true);

    try {
      const res = await fetch("/api/mitra/pos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courtId: selectedCourtId,
          date,
          timeSlot: selectedSlot.timeSlot,
          customerName,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mencatat transaksi POS");
        await refreshGrid(date);
        return;
      }

      setBookings((prev) => [data.booking, ...prev]);
      setSuccessMsg(
        `Berhasil dicatat: ${data.booking.bookingCode} (${data.booking.courtName} pukul ${data.booking.timeSlot} WIB). Slot otomatis tertutup di aplikasi pemain.`
      );
      setCustomerName("");
      setSelectedSlot(null);
      await refreshGrid(date);
    } catch {
      setError("Gagal menghubungi server POS.");
    } finally {
      setBusy(false);
    }
  }

  const activeCourt = courts.find((c) => c.courtId === selectedCourtId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2563EB]">
            <ClipboardList className="h-3.5 w-3.5" />
            Jadwal Real-Time & Kasir Walk-in (POS)
          </div>
          <h1 className="mt-2 text-xl font-bold text-[#1B365D] sm:text-2xl">
            Operasional Harian — {venue.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Klik slot kosong pada jadwal untuk langsung mencatat penyewa walk-in (maksimal 3 klik).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-[#2563EB]" />
          <input
            type="date"
            value={date}
            onChange={(e) => {
              const nextDate = e.target.value;
              setDate(nextDate);
              setSelectedSlot(null);
              refreshGrid(nextDate);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#1B365D]"
          />
          <button
            type="button"
            onClick={() => refreshGrid(date)}
            disabled={loadingGrid}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loadingGrid ? "animate-spin" : ""}`}
            />
            Sinkronkan
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-2 rounded-2xl border border-teal-200 bg-teal-50 p-4 text-xs font-medium text-[#0F766E]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Live Court Grid */}
        <div className="space-y-4 lg:col-span-2">
          {courts.map((court) => (
            <div
              key={court.courtId}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#1B365D]">
                  {court.courtName}
                </h2>
                <span className="text-[11px] text-slate-500">
                  {court.surface}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-7">
                {court.slots.map((slot) => {
                  const isPicked =
                    selectedCourtId === court.courtId &&
                    selectedSlot?.timeSlot === slot.timeSlot;
                  let style =
                    "border-emerald-200 bg-emerald-50/50 text-[#1B365D] hover:border-[#2563EB]";
                  let label = "Kosong";

                  if (slot.status === "BOOKED") {
                    style =
                      "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400";
                    label = "Terisi";
                  } else if (slot.status === "LOCKED") {
                    style =
                      "cursor-not-allowed border-amber-300 bg-amber-50 text-amber-800";
                    label = "Lock Online";
                  } else if (isPicked) {
                    style =
                      "border-[#2563EB] bg-blue-50 text-[#2563EB] ring-2 ring-[#2563EB]";
                    label = "Dipilih";
                  }

                  return (
                    <button
                      key={slot.timeSlot}
                      type="button"
                      disabled={slot.status !== "AVAILABLE"}
                      onClick={() => {
                        setError(null);
                        setSuccessMsg(null);
                        setSelectedCourtId(court.courtId);
                        setSelectedSlot(slot);
                      }}
                      className={`flex flex-col items-center rounded-xl border p-2 text-center transition ${style}`}
                    >
                      <span className="text-xs font-extrabold">
                        {slot.timeSlot}
                      </span>
                      <span className="mt-0.5 text-[10px] font-semibold">
                        {slot.status === "LOCKED" ? (
                          <span className="inline-flex items-center gap-0.5">
                            <Lock className="h-2.5 w-2.5" />
                            Lock
                          </span>
                        ) : (
                          label
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* 3-Click Walk-in POS Form */}
        <div>
          <div className="sticky top-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-[#1B365D]">
              <UserPlus className="h-5 w-5 text-[#2563EB]" />
              <h2 className="text-base font-bold">Form Kasir Walk-in (POS)</h2>
            </div>

            {!selectedSlot ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-xs text-slate-500">
                Langkah 1: Pilih salah satu slot <strong>Kosong</strong> di jadwal sebelah kiri untuk memulai input walk-in.
              </div>
            ) : (
              <form onSubmit={handleSubmitPos} className="mt-4 space-y-4">
                <div className="rounded-xl bg-blue-50/60 p-3.5 text-xs">
                  <p className="font-bold text-[#1B365D]">
                    {activeCourt?.courtName}
                  </p>
                  <p className="mt-0.5 text-slate-600">
                    {date} • Pukul {selectedSlot.timeSlot} WIB
                  </p>
                  <p className="mt-1.5 text-sm font-extrabold text-[#0F766E]">
                    Tarif: {formatRupiah(selectedSlot.finalPrice)}
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Nama Pelanggan Walk-in
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Pak Hendra / Tim Sore"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Metode Pembayaran di Kasir
                  </label>
                  <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
                    {(["CASH", "QRIS"] as const).map((m) => (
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
                        {m === "CASH" ? "Tunai (Cash)" : "QRIS Kasir"}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-xl bg-[#1B365D] py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
                >
                  {busy
                    ? "Menyimpan Transaksi..."
                    : "Catat Transaksi Walk-in (POS)"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Live Transaction Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-bold text-[#1B365D]">
            Riwayat Jadwal & Transaksi Terkini ({bookings.length})
          </h2>
        </div>
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Kode</th>
              <th className="px-4 py-3">Tanggal & Jam</th>
              <th className="px-4 py-3">Lapangan</th>
              <th className="px-4 py-3">Pelanggan</th>
              <th className="px-4 py-3">Kanal</th>
              <th className="px-4 py-3 text-right">Tarif</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bookings.map((b) => (
              <tr key={b.id} className="hover:bg-slate-50/60">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-[#2563EB]">
                  {b.bookingCode}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {b.date} • {b.timeSlot}
                </td>
                <td className="px-4 py-3 font-medium text-[#1B365D]">
                  {b.courtName}
                </td>
                <td className="px-4 py-3 text-slate-700">{b.customerName}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      b.channel === "ONLINE"
                        ? "bg-blue-50 text-[#2563EB]"
                        : "bg-teal-50 text-[#0F766E]"
                    }`}
                  >
                    {b.channel}
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-semibold text-[#1B365D]">
                  {formatRupiah(b.finalPrice)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
