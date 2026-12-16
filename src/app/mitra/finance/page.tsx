import { redirect } from "next/navigation";
import { Wallet } from "lucide-react";
import { requireMitraContext } from "@/lib/mitra-context";
import { MitraLayout } from "@/components/MitraLayout";
import { formatRupiah } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function MitraFinancePage() {
  const { user, db, venue } = await requireMitraContext();

  // Defense-in-depth RBAC check
  if (user.role !== "VENUE_OWNER") {
    redirect("/mitra?denied=finance");
  }

  const bookings = db.bookings.filter((b) => b.venueId === venue.id);
  const gross = bookings.reduce((s, b) => s + b.finalPrice, 0);
  const commission = bookings.reduce((s, b) => s + b.commissionAmount, 0);
  const net = bookings.reduce((s, b) => s + b.netSettlement, 0);

  return (
    <MitraLayout user={user} venueName={venue.name}>
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2563EB]">
          <Wallet className="h-3.5 w-3.5" />
          Khusus Pemilik Venue (RBAC Protected)
        </div>
        <h1 className="mt-2 text-xl font-bold text-[#1B365D] sm:text-2xl">
          Laporan Keuangan & Settlement — {venue.name}
        </h1>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Total Omzet Kotor</p>
          <p className="mt-1 text-2xl font-extrabold text-[#1B365D]">
            {formatRupiah(gross)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">
            Komisi Platform Courtix (5% Online)
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#2563EB]">
            {formatRupiah(commission)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">
            Saldo Bersih Siap Settlement
          </p>
          <p className="mt-1 text-2xl font-extrabold text-[#0F766E]">
            {formatRupiah(net)}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Kode</th>
              <th className="px-4 py-3">Kanal</th>
              <th className="px-4 py-3 text-right">Harga</th>
              <th className="px-4 py-3 text-right">Komisi (5%)</th>
              <th className="px-4 py-3 text-right">Settlement Mitra</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bookings.map((b) => (
              <tr key={b.id}>
                <td className="px-4 py-3 font-mono text-xs font-semibold text-[#1B365D]">
                  {b.bookingCode}
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">{b.channel}</td>
                <td className="px-4 py-3 text-right">{formatRupiah(b.finalPrice)}</td>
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
    </MitraLayout>
  );
}
