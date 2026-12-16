import Link from "next/link";
import { MapPin, Star, Sparkles, Clock, ArrowRight } from "lucide-react";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { PlayerLayout } from "@/components/PlayerLayout";
import { formatRupiah } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const user = await getSessionUser();
  const db = getDb();

  return (
    <PlayerLayout user={user}>
      {/* AI Conversational Booking Banner */}
      <div className="mb-6 rounded-2xl bg-gradient-to-r from-[#1B365D] to-[#0F766E] p-5 text-white shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold text-teal-200">
              <Sparkles className="h-3.5 w-3.5" />
              AI Conversational Booking (MVP)
            </div>
            <h1 className="text-xl font-bold sm:text-2xl">
              Cari Lapangan Lintas Venue & Cabang Olahraga
            </h1>
            <p className="mt-1 text-xs text-blue-100 sm:text-sm">
              Semua mitra lapangan Bulu Tangkis, Futsal, Padel, dan Mini Soccer tergabung dalam satu tempat.
            </p>
          </div>
          <Link
            href="/events"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#1B365D] shadow-sm transition hover:bg-blue-50"
          >
            Lihat Event & Fun Games
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Venue Grid */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-bold text-[#1B365D] sm:text-lg">
          Venue Mitra Terintegrasi ({db.venues.length} Lokasi)
        </h2>
        <span className="text-xs font-medium text-slate-500">
          Jam Operasional 08:00 - 22:00 WIB
        </span>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {db.venues.map((venue) => {
          const minPrice = Math.min(...venue.courts.map((c) => c.offPeakPrice));
          const maxPrice = Math.max(...venue.courts.map((c) => c.peakPrice));
          return (
            <div
              key={venue.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#2563EB]/50"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-[#2563EB]">
                    {venue.sport}
                  </span>
                  <div className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                    {venue.rating}
                  </div>
                </div>

                <h3 className="mt-3 text-lg font-bold text-[#1B365D]">
                  {venue.name}
                </h3>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                  {venue.address}, {venue.district}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {venue.facilities.map((fac) => (
                    <span
                      key={fac}
                      className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                    >
                      {fac}
                    </span>
                  ))}
                </div>

                <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span>Jumlah Lapangan</span>
                    <span className="font-bold text-[#1B365D]">
                      {venue.courts.length} Lapangan
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span>Tarif Off-Peak (08:00 - 17:00)</span>
                    <span className="font-semibold text-[#0F766E]">
                      Mulai {formatRupiah(minPrice)}/jam
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span>Tarif Peak (17:00 - 22:00)</span>
                    <span className="font-semibold text-[#1B365D]">
                      Hingga {formatRupiah(maxPrice)}/jam
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  Jadwal Real-Time
                </span>
                <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#2563EB]">
                  Booking Instan (Tahap 2)
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </PlayerLayout>
  );
}
