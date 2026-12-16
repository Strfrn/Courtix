import { Trophy, Calendar, MapPin, Users } from "lucide-react";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { PlayerLayout } from "@/components/PlayerLayout";
import { formatRupiah } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const user = await getSessionUser();
  const db = getDb();

  return (
    <PlayerLayout user={user}>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-[#1B365D] sm:text-2xl">
          Event Olahraga, Turnamen & Fun Games
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Ikuti event resmi dari Courtix maupun turnamen yang diselenggarakan langsung oleh mitra venue.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {db.events.map((evt) => {
          const isPlatform = evt.hostType === "PLATFORM_HOSTED";
          const pct = Math.min(
            100,
            Math.round((evt.registeredCount / evt.maxParticipants) * 100)
          );
          return (
            <div
              key={evt.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      isPlatform
                        ? "bg-teal-50 text-[#0F766E]"
                        : "bg-blue-50 text-[#2563EB]"
                    }`}
                  >
                    {isPlatform ? "Event Resmi Courtix" : "Event Mitra"}
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    {evt.sport}
                  </span>
                </div>

                <h2 className="mt-3 text-base font-bold text-[#1B365D]">
                  {evt.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {evt.description}
                </p>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-[#0F766E]" />
                    {evt.venueName}
                  </p>
                  <p className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-[#2563EB]" />
                    {evt.date} ({evt.timeRange})
                  </p>
                  <p className="flex items-center gap-2">
                    <Trophy className="h-3.5 w-3.5 text-amber-600" />
                    {evt.prizePool}
                  </p>
                </div>

                <div className="mt-4">
                  <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-600">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      Kuota Peserta
                    </span>
                    <span>
                      {evt.registeredCount} / {evt.maxParticipants}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#0F766E]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                <div>
                  <p className="text-[10px] text-slate-500">Biaya Pendaftaran</p>
                  <p className="text-sm font-bold text-[#1B365D]">
                    {formatRupiah(evt.entryFee)}
                  </p>
                </div>
                <span className="rounded-xl bg-teal-50 px-3 py-1.5 text-xs font-bold text-[#0F766E]">
                  Daftar (Tahap 2)
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </PlayerLayout>
  );
}
