import Link from "next/link";
import { Ticket, Calendar, Clock, CheckCircle2 } from "lucide-react";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { PlayerLayout } from "@/components/PlayerLayout";
import { formatRupiah } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function TicketsPage() {
  const user = await getSessionUser();
  const db = getDb();

  const myBookings = user
    ? db.bookings.filter((b) => b.userId === user.id)
    : [];

  return (
    <PlayerLayout user={user}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1B365D] sm:text-2xl">
            Tiket & Riwayat Pemesanan
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Daftar booking lapangan terkonfirmasi beserta kode tiket QR Anda.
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
      ) : myBookings.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          Belum ada pemesanan aktif.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {myBookings.map((bk) => (
            <div
              key={bk.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#2563EB]">
                  {bk.bookingCode}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0F766E]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {bk.status}
                </span>
              </div>

              <h3 className="mt-2.5 text-base font-bold text-[#1B365D]">
                {bk.venueName}
              </h3>
              <p className="text-xs font-medium text-slate-600">
                {bk.courtName} ({bk.sport})
              </p>

              <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#2563EB]" />
                  {bk.date}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#0F766E]" />
                  {bk.timeSlot} WIB
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <span className="text-slate-500">
                  Metode: {bk.paymentMethod}
                  {bk.splitCount > 1 ? ` (Split ${bk.splitCount} org)` : ""}
                </span>
                <span className="text-sm font-bold text-[#1B365D]">
                  {formatRupiah(bk.finalPrice)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </PlayerLayout>
  );
}
