import { Sparkles } from "lucide-react";
import { requireMitraContext } from "@/lib/mitra-context";
import { MitraLayout } from "@/components/MitraLayout";

export const dynamic = "force-dynamic";

export default async function MitraAiPage() {
  const { user, db, venue } = await requireMitraContext();
  const promos = db.promos.filter((p) => p.venueId === venue.id);

  return (
    <MitraLayout user={user} venueName={venue.name}>
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
          <Sparkles className="h-3.5 w-3.5" />
          AI Occupancy Forecasting & Dynamic Pricing
        </div>
        <h1 className="mt-2 text-xl font-bold text-[#1B365D] sm:text-2xl">
          Wawasan AI untuk {venue.name}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Pratinjau rekomendasi promo jam sepi (off-peak). Grafik interaktif Recharts dan tombol penerapan promo otomatis akan diaktifkan pada Tahap 3.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-[#1B365D]">
            Rekomendasi AI Dynamic Pricing
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Berdasarkan histori keterisian, slot pukul 10:00 - 15:00 WIB memiliki okupansi rendah (~22%).
          </p>
          <div className="mt-4 space-y-3">
            {promos.map((pr) => (
              <div
                key={pr.id}
                className="rounded-xl border border-teal-200 bg-teal-50/50 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#1B365D]">
                    {pr.label}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#0F766E] ring-1 ring-teal-200">
                    Diskon {pr.discountPercent}%
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Berlaku pukul {pr.startHour}:00 - {pr.endHour}:00 WIB • Status:{" "}
                  <strong>{pr.active ? "Aktif" : "Menunggu Aktivasi (Tahap 3)"}</strong>
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-[#1B365D]">
            AI Operational Assistant
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Jam puncak venue Anda berada pada rentang <strong>18:00 - 21:00 WIB</strong> dengan tingkat keterisian tertinggi pada Lapangan A (Karpet BWF). Aktifkan promo off-peak untuk meningkatkan utilisasi jam siang.
          </p>
        </div>
      </div>
    </MitraLayout>
  );
}
