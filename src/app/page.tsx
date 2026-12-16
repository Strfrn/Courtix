import Link from "next/link";
import {
  Sparkles,
  ShieldCheck,
  CalendarCheck,
  Trophy,
  ArrowRight,
  Building2,
  Smartphone,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1B365D] text-white shadow-sm">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-[#1B365D]">
                Courtix
              </span>
              <span className="ml-2 hidden rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-[#0F766E] sm:inline-block">
                MVP Beta
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/explore"
              className="hidden text-sm font-medium text-slate-600 transition hover:text-[#1B365D] sm:inline-block"
            >
              Jelajah Lapangan
            </Link>
            <Link
              href="/events"
              className="hidden text-sm font-medium text-slate-600 transition hover:text-[#1B365D] sm:inline-block"
            >
              Event Olahraga
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              Masuk / Demo
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#1B365D] via-[#1E3A8A] to-[#0F766E] py-16 text-white sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-3xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-teal-300" />
              All-in-One Sports Court Management & AI Partnership Platform
            </div>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Satu Ekosistem untuk Booking Lapangan, Manajemen Venue & Event Olahraga.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-blue-100 sm:text-lg">
              Courtix menyatukan venue Bulu Tangkis, Futsal, Padel, hingga Mini Soccer dalam satu aplikasi terpusat. Dilengkapi penguncian slot anti double-booking, kasir POS, event komunitas, dan kecerdasan buatan (AI).
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#1B365D] shadow-md transition hover:bg-blue-50"
              >
                <Smartphone className="h-4 w-4 text-[#2563EB]" />
                Coba Demo Akun (Pemain / Mitra)
              </Link>
              <Link
                href="/explore"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                Lihat Katalog Venue
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
              <Smartphone className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-[#1B365D]">
              Multi-Platform Terpadu
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Mobile/PWA untuk pemain mencari & membayar lapangan lintas venue, plus Web Dashboard lengkap bagi mitra pengelola.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E]">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-[#1B365D]">
              AI Fungsional & Akurat
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              AI Conversational Booking untuk pemain dan AI Dynamic Pricing untuk membantu mitra mengisi jam sepi (off-peak).
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1B365D]">
              <Building2 className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-[#1B365D]">
              POS, Komisi & Settlement
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Sinkronisasi jadwal online & walk-in POS dengan pemotongan komisi otomatis, split bill, dan kontrol akses RBAC.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E]">
              <Trophy className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-[#1B365D]">
              Kolaborasi Event Olahraga
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Mendukung turnamen dan fun games baik yang dipasarkan oleh mitra lapangan maupun event resmi Courtix.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-[#0F766E]" />
            <div>
              <h3 className="text-sm font-bold text-[#1B365D]">
                Keamanan Data & Transaksi Teruji
              </h3>
              <p className="text-xs text-slate-600 sm:text-sm">
                Autentikasi JWT + bcrypt, isolasi peran Owner vs Kasir (RBAC), penguncian slot anti double-booking, dan verifikasi webhook HMAC-SHA256.
              </p>
            </div>
          </div>
          <Link
            href="/login"
            className="shrink-0 rounded-xl bg-[#1B365D] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Buka Quick Login
          </Link>
        </div>
      </section>
    </div>
  );
}
