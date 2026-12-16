import { Trophy } from "lucide-react";
import { requireMitraContext } from "@/lib/mitra-context";
import { MitraLayout } from "@/components/MitraLayout";
import { formatRupiah } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function MitraEventsPage() {
  const { user, db, venue } = await requireMitraContext();
  const venueEvents = db.events.filter((e) => e.venueId === venue.id);

  return (
    <MitraLayout user={user} venueName={venue.name}>
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
          <Trophy className="h-3.5 w-3.5" />
          Manajemen Event Mitra
        </div>
        <h1 className="mt-2 text-xl font-bold text-[#1B365D] sm:text-2xl">
          Event di {venue.name}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Daftar turnamen dan fun games yang diselenggarakan di venue Anda. Form pembuatan Event Mitra baru akan diaktifkan pada Tahap 3.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {venueEvents.map((evt) => (
          <div
            key={evt.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#2563EB]">
              {evt.hostType === "VENUE_HOSTED" ? "Event Mitra" : "Kemitraan Courtix"}
            </span>
            <h2 className="mt-3 text-base font-bold text-[#1B365D]">
              {evt.title}
            </h2>
            <p className="mt-1 text-xs text-slate-600">{evt.description}</p>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
              <span className="text-slate-600">
                Peserta: {evt.registeredCount} / {evt.maxParticipants}
              </span>
              <span className="font-bold text-[#0F766E]">
                Tiket: {formatRupiah(evt.entryFee)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </MitraLayout>
  );
}
