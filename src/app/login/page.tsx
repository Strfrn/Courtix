"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CalendarCheck,
  User,
  Building2,
  Calculator,
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

const DEMO_ACCOUNTS = [
  {
    role: "PLAYER",
    title: "Pemain (Konsumen)",
    email: "pemain@courtix.id",
    desc: "Akses katalog 4 venue lintas cabang, event olahraga, dan tiket booking.",
    badge: "Mobile / PWA",
    color: "border-blue-200 hover:border-[#2563EB] bg-blue-50/40",
    iconBg: "bg-[#2563EB] text-white",
    icon: User,
  },
  {
    role: "VENUE_OWNER",
    title: "Pemilik Venue (Mitra)",
    email: "owner@courtix.id",
    desc: "Akses penuh Web Dashboard: Jadwal & POS, AI Dynamic Pricing, Keuangan & Event Mitra.",
    badge: "Full Access",
    color: "border-slate-200 hover:border-[#1B365D] bg-slate-50/70",
    iconBg: "bg-[#1B365D] text-white",
    icon: Building2,
  },
  {
    role: "CASHIER",
    title: "Staf Kasir (Mitra)",
    email: "kasir@courtix.id",
    desc: "Akses terbatas Jadwal & Kasir POS (akses Keuangan/Settlement diblokir oleh RBAC).",
    badge: "Restricted RBAC",
    color: "border-teal-200 hover:border-[#0F766E] bg-teal-50/40",
    iconBg: "bg-[#0F766E] text-white",
    icon: Calculator,
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("pemain@courtix.id");
  const [password, setPassword] = useState("courtix123");
  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submitLogin(loginEmail: string, loginPassword: string, tag: string) {
    setError(null);
    setLoadingRole(tag);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal masuk");
        setLoadingRole(null);
        return;
      }
      router.push(data.redirectTo || "/explore");
      router.refresh();
    } catch {
      setError("Koneksi gagal. Silakan coba lagi.");
      setLoadingRole(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B365D] text-white shadow-sm">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#1B365D]">Courtix</h1>
              <p className="text-xs text-slate-500">
                All-in-One Sports Court Management
              </p>
            </div>
          </Link>
          <Link
            href="/"
            className="text-sm font-medium text-slate-600 hover:text-[#1B365D]"
          >
            Kembali ke Beranda
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          {/* Quick Login Switcher */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-3">
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#0F766E]" />
              <h2 className="text-lg font-bold text-[#1B365D]">
                Quick Login Switcher (Akun Demo)
              </h2>
            </div>
            <p className="mb-5 text-sm text-slate-600">
              Pilih peran di bawah untuk langsung menguji pemisahan tampilan dan hak akses (RBAC) menggunakan token JWT terenkripsi:
            </p>

            <div className="space-y-3">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                const isLoading = loadingRole === acc.role;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    disabled={loadingRole !== null}
                    onClick={() => submitLogin(acc.email, "courtix123", acc.role)}
                    className={`flex w-full items-start gap-4 rounded-xl border p-4 text-left transition ${acc.color} disabled:opacity-60`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${acc.iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#1B365D]">
                          {acc.title}
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200">
                          {acc.badge}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{acc.desc}</p>
                      <p className="mt-1.5 text-[11px] font-mono text-slate-500">
                        {acc.email} / courtix123
                      </p>
                    </div>
                    <ArrowRight className="mt-2 h-4 w-4 shrink-0 text-slate-400" />
                    {isLoading && (
                      <span className="text-xs font-semibold text-[#2563EB]">
                        Memproses...
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Standard Login Form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <h2 className="text-lg font-bold text-[#1B365D]">Masuk Manual</h2>
            <p className="mt-1 text-xs text-slate-500">
              Autentikasi berbasis JWT (HS256) & bcrypt.
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitLogin(email, password, "MANUAL");
              }}
              className="mt-5 space-y-4"
            >
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
                    placeholder="nama@courtix.id"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Kata Sandi
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loadingRole !== null}
                className="w-full rounded-xl bg-[#1B365D] py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {loadingRole === "MANUAL" ? "Memverifikasi..." : "Masuk"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
