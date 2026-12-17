"use client";

import { Wallet, Download } from "lucide-react";
import type { Booking, Venue } from "@/types/courtix";
import { formatRupiah } from "@/lib/format";

export function MitraFinanceClient({
  venue,
  bookings,
}: {
  venue: Venue;
  bookings: Booking[];
}) {
  const onlineRevenue = bookings
    .filter((b) => b.channel === "ONLINE")
    .reduce((s, b) => s + b.finalPrice, 0);
  const posRevenue = bookings
    .filter((b) => b.channel === "WALK_IN_POS")
    .reduce((s, b) => s + b.finalPrice, 0);
  const grossRevenue = onlineRevenue + posRevenue;
  const totalCommission = bookings.reduce((s, b) => s + b.commissionAmount, 0);
  const netSettlement = bookings.reduce((s, b) => s + b.netSettlement, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2563EB]">
            <Wallet className="h-3.5 w-3.5" />
            Khusus Pemilik Venue (RBAC Protected)
          </div>
          <h1 className="mt-2 text-xl font-bold text-[#1B365D] sm:text-2xl">
            Laporan Keuangan & Settlement — {venue.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Rekapitulasi otomatis pendapatan Online, Walk-in POS, potongan komisi Courtix (5% transaksi online), dan saldo bersih mitra.
          </p>
        </div>

        <a
          href="/api/mitra/finance/export"
          download="laporan-keuangan-courtix.csv"
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800"
        >
          <Download className="h-4 w-4" />
          Ekspor Laporan CSV
        </a>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Omzet Online</p>
          <p className="mt-1 text-xl font-extrabold text-[#1B365D]">
            {formatRupiah(onlineRevenue)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">QRIS, VA & E-Wallet</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Omzet Walk-in POS</p>
          <p className="mt-1 text-xl font-extrabold text-[#1B365D]">
            {formatRupiah(posRevenue)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">0% Komisi Platform</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">
            Potongan Komisi Courtix (5%)
          </p>
          <p className="mt-1 text-xl font-extrabold text-[#2563EB]">
            {formatRupiah(totalCommission)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Dari total kotor {formatRupiah(grossRevenue)}
          </p>
        </div>

        <div className="rounded-2xl border border-teal-200 bg-teal-50/40 p-5 shadow-sm">
          <p className="text-xs font-semibold text-[#0F766E]">
            Saldo Siap Settlement
          </p>
          <p className="mt-1 text-xl font-extrabold text-[#0F766E]">
            {formatRupiah(netSettlement)}
          </p>
          <p className="mt-1 text-[11px] text-slate-600">
            Pendapatan bersih mitra
          </p>
        </div>
      </div>

      {/* Financial Ledger */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Kode</th>
              <th className="px-4 py-3">Tanggal & Jam</th>
              <th className="px-4 py-3">Kanal</th>
              <th className="px-4 py-3 text-right">Harga Akhir</th>
              <th className="px-4 py-3 text-right">Komisi (5%)</th>
              <th className="px-4 py-3 text-right">Settlement Mitra</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bookings.map((b) => (
              <tr key={b.id} className="hover:bg-slate-50/60">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-[#1B365D]">
                  {b.bookingCode}
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {b.date} • {b.timeSlot}
                </td>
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
                <td className="px-4 py-3 text-right">
                  {formatRupiah(b.finalPrice)}
                </td>
                <td className="px-4 py-3 text-right text-[#2563EB]">
                  {formatRupiah(b.commissionAmount)}
                </td>
                <td className="px-4 py-3 text-right font-bold text-[#0F766E]">
                  {formatRupiah(b.netSettlement)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
