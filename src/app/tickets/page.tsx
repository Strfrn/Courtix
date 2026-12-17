import Link from "next/link";
import { Ticket, Calendar, Clock, CheckCircle2, Trophy } from "lucide-react";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { PlayerLayout } from "@/components/PlayerLayout";
import { QrCodeSvg } from "@/components/QrCodeSvg";
import { formatRupiah } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function TicketsPage() {
  const user = await getSessionUser();
  const db = getDb();

  const myBookings = user
    ? db.bookings.filter((b) => b.userId === user.id && b.status === "CONFIRMED")
    : [];
  const myEvents = user
    ? db.eventRegistrations.filter((r) => r.userId === user.id)
    : [];

  return (
    <PlayerLayout user={user}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1B365D] sm:text-2xl">
            Tiket & Riwayat Pemesanan
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tunjukkan kode QR E-Ticket di lokasi venue untuk check-in lapangan maupun event.
          </p>
        </div>
        <Link
          href="/explore"
          className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          Cari Lapangan Lain
        </Link>
      </div>

      {!user ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <Ticket className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-bold text-[#1B365D]">
            Silakan Masuk Terlebih Dahulu
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Gunakan akun demo Pemain di halaman login untuk melihat tiket booking Anda.
          </p>
          <Link
            href="/login"
            className="mt-4 inline-block rounded-xl bg-[#1B365D] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Masuk dengan Akun Demo
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Court Booking Tickets */}
          <section>
            <h2 className="mb-3 text-base font-bold text-[#1B365D]">
              E-Ticket Sewa Lapangan ({myBookings.length})
            </h2>
            {myBookings.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
                Belum ada pemesanan lapangan terkonfirmasi.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {myBookings.map((bk) => (
                  <div
                    key={bk.id}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#2563EB]">
                          {bk.bookingCode}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0F766E]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {bk.status}
                        </span>
                      </div>

                      <h3 className="mt-2 text-base font-bold text-[#1B365D]">
                        {bk.venueName}
                      </h3>
                      <p className="text-xs font-medium text-slate-600">
                        {bk.courtName} ({bk.sport})
                      </p>

                      <div className="mt-2.5 flex flex-wrap gap-3 text-xs text-slate-600">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-[#2563EB]" />
                          {bk.date}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#0F766E]" />
                          {bk.timeSlot} WIB
                        </span>
                      </div>

                      <div className="mt-3 text-xs text-slate-500">
                        {bk.paymentMethod}
                        {bk.splitCount > 1 ? ` (Split ${bk.splitCount} org)` : ""} •{" "}
                        <strong className="text-[#1B365D]">
                          {formatRupiah(bk.finalPrice)}
                        </strong>
                      </div>
                    </div>

                    <div className="shrink-0 text-center">
                      <QrCodeSvg value={bk.bookingCode} size={88} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Event Tickets */}
          {myEvents.length > 0 && (
            <section>
              <h2 className="mb-3 text-base font-bold text-[#1B365D]">
                E-Ticket Event Olahraga ({myEvents.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {myEvents.map((reg) => {
                  const evt = db.events.find((e) => e.id === reg.eventId);
                  return (
                    <div
                      key={reg.id}
                      className="flex items-center justify-between gap-4 rounded-2xl border border-teal-200 bg-white p-5 shadow-sm"
                    >
                      <div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0F766E]">
                          <Trophy className="h-3.5 w-3.5" />
                          Peserta Terdaftar
                        </span>
                        <h3 className="mt-2 text-base font-bold text-[#1B365D]">
                          {evt?.title || reg.eventId}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-600">
                          Peserta: <strong>{reg.participantName}</strong>
                        </p>
                        <p className="mt-1 font-mono text-xs font-bold text-[#2563EB]">
                          {reg.ticketCode}
                        </p>
                      </div>
                      <QrCodeSvg value={reg.ticketCode} size={84} />
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </PlayerLayout>
  );
}
