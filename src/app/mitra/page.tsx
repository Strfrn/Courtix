import Link from "next/link";
import {
  ShieldAlert,
  CalendarCheck,
  TrendingUp,
  Wallet,
  Building2,
  ClipboardList,
  Sparkles,
} from "lucide-react";
import { requireMitraContext } from "@/lib/mitra-context";
import { MitraLayout } from "@/components/MitraLayout";
import { formatRupiah, formatRoleLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function MitraDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const { user, db, venue } = await requireMitraContext();
  const sp = await searchParams;
  const isOwner = user.role === "VENUE_OWNER";
  const today = new Date().toISOString().slice(0, 10);

  const venueBookings = db.bookings.filter((b) => b.venueId === venue.id);
  const todayBookings = venueBookings.filter((b) => b.date === today);
  const totalSlotsToday = venue.courts.length * 14;
  const occupancyPct = Math.round((todayBookings.length / totalSlotsToday) * 100);

  const grossRevenue = venueBookings.reduce((s, b) => s + b.finalPrice, 0);
  const netSettlement = venueBookings.reduce((s, b) => s + b.netSettlement, 0);

  const deniedLabels: Record<string, string> = {
    finance: "Keuangan & Settlement",
    ai: "AI Insights & Dynamic Pricing",
    events: "Event Mitra",
  };

  return (
    <MitraLayout user={user} venueName={venue.name}>
      {sp.denied && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div className="text-xs sm:text-sm">
            <p className="font-bold">Akses Ditolak oleh Kebijakan RBAC</p>
            <p className="mt-0.5">
              Akun Anda berperan sebagai <strong>{formatRoleLabel(user.role)}</strong>. Halaman{" "}
              <em>{deniedLabels[sp.denied] || "tersebut"}</em> hanya dapat diakses oleh{" "}
              <strong>Pemilik Venue</strong>.
            </p>
          </div>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#1B365D] sm:text-2xl">
            Dashboard Operasional: {venue.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Masuk sebagai <span className="font-semibold text-[#1B365D]">{user.name}</span> ({formatRoleLabel(user.role)})
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/mitra/pos"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <ClipboardList className="h-4 w-4" />
            Buka Kasir POS
          </Link>
          {isOwner && (
            <Link
              href="/mitra/ai"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              <Sparkles className="h-4 w-4" />
              AI Insights
            </Link>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Booking Hari Ini</span>
            <CalendarCheck className="h-4 w-4 text-[#2563EB]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#1B365D]">
            {todayBookings.length} Slot
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Dari {totalSlotsToday} kapasitas slot hari ini
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Okupansi Hari Ini</span>
            <TrendingUp className="h-4 w-4 text-[#0F766E]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F766E]">
            {occupancyPct}%
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {venue.courts.length} lapangan aktif ({venue.sport})
          </p>
        </div>

        {isOwner ? (
          <>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold">Total Omzet Tercatat</span>
                <Wallet className="h-4 w-4 text-[#2563EB]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#1B365D]">
                {formatRupiah(grossRevenue)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Online + Kasir Walk-in (POS)
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold">Saldo Bersih Mitra</span>
                <Building2 className="h-4 w-4 text-[#0F766E]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#0F766E]">
                {formatRupiah(netSettlement)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Setelah potongan komisi 5% online
              </p>
            </div>
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 sm:col-span-2">
            <p className="text-xs font-bold text-slate-700">
              Ringkasan Keuangan Disembunyikan (RBAC Kasir)
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Staf Kasir hanya mengelola jadwal lapangan dan input transaksi walk-in POS. Total omzet dan settlement hanya terlihat oleh Pemilik Venue.
            </p>
          </div>
        )}
      </div>

      {/* Court Status & Today Schedule */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-[#1B365D]">
            Daftar Lapangan ({venue.courts.length})
          </h2>
          <div className="mt-4 space-y-3">
            {venue.courts.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3.5"
              >
                <div>
                  <p className="text-sm font-bold text-[#1B365D]">{c.name}</p>
                  <p className="text-xs text-slate-500">
                    {c.surface} • {c.isIndoor ? "Indoor" : "Outdoor"}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-semibold text-[#0F766E]">
                    Off-Peak: {formatRupiah(c.offPeakPrice)}
                  </p>
                  <p className="font-semibold text-[#1B365D]">
                    Peak: {formatRupiah(c.peakPrice)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-[#1B365D]">
            Jadwal Pemesanan Hari Ini ({today})
          </h2>
          <div className="mt-4 space-y-3">
            {todayBookings.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada booking hari ini.</p>
            ) : (
              todayBookings.map((bk) => (
                <div
                  key={bk.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-[#1B365D]">
                      {bk.timeSlot} WIB — {bk.courtName}
                    </p>
                    <p className="text-xs text-slate-600">
                      {bk.customerName} •{" "}
                      <span className="font-semibold">{bk.channel}</span>
                    </p>
                  </div>
                  <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-[#0F766E]">
                    {bk.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </MitraLayout>
  );
}
