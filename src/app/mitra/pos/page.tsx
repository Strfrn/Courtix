import { ClipboardList } from "lucide-react";
import { requireMitraContext } from "@/lib/mitra-context";
import { MitraLayout } from "@/components/MitraLayout";
import { formatRupiah } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function MitraPosPage() {
  const { user, db, venue } = await requireMitraContext();
  const today = new Date().toISOString().slice(0, 10);
  const bookings = db.bookings.filter((b) => b.venueId === venue.id);

  return (
    <MitraLayout user={user} venueName={venue.name}>
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2563EB]">
          <ClipboardList className="h-3.5 w-3.5" />
          Jadwal Real-Time & Kasir Walk-in (POS)
        </div>
        <h1 className="mt-2 text-xl font-bold text-[#1B365D] sm:text-2xl">
          Operasional Harian — {venue.name}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Menampilkan sinkronisasi jadwal booking online dan pencatatan kasir walk-in ({today}). Form input POS interaktif akan diaktifkan pada Tahap 3.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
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
    </MitraLayout>
  );
}
