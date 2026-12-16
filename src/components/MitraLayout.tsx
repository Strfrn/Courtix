"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarCheck,
  LayoutDashboard,
  ClipboardList,
  Sparkles,
  Wallet,
  Trophy,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import type { SafeUser } from "@/types/courtix";
import { formatRoleLabel } from "@/lib/format";

export function MitraLayout({
  user,
  venueName,
  children,
}: {
  user: SafeUser;
  venueName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isOwner = user.role === "VENUE_OWNER";

  const navItems = [
    { href: "/mitra", label: "Ringkasan Venue", icon: LayoutDashboard, ownerOnly: false },
    { href: "/mitra/pos", label: "Jadwal & Kasir POS", icon: ClipboardList, ownerOnly: false },
    { href: "/mitra/ai", label: "AI Dynamic Pricing", icon: Sparkles, ownerOnly: false },
    { href: "/mitra/finance", label: "Keuangan & Settlement", icon: Wallet, ownerOnly: true },
    { href: "/mitra/events", label: "Event Mitra", icon: Trophy, ownerOnly: false },
  ].filter((item) => !item.ownerOnly || isOwner);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-[#1B365D] text-white lg:flex">
        <div className="flex items-center gap-2.5 border-b border-white/10 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB] text-white">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold leading-tight">Courtix Mitra</p>
            <p className="text-[11px] text-blue-200">{venueName}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-[#2563EB] text-white shadow-sm"
                    : "text-blue-100 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 rounded-xl bg-white/10 p-3">
            <p className="text-xs font-bold text-white">{user.name}</p>
            <p className="mt-0.5 text-[11px] text-blue-200">
              Role: {formatRoleLabel(user.role)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            Ganti Akun / Keluar
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-[#1B365D] px-4 py-3 text-white lg:hidden">
        <div className="flex items-center gap-2">
          <CalendarCheck className="h-5 w-5 text-blue-300" />
          <span className="text-sm font-bold">Courtix Mitra</span>
          <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px]">
            {formatRoleLabel(user.role)}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg p-1.5 hover:bg-white/10"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-b border-slate-200 bg-[#1B365D] px-4 py-3 text-white lg:hidden">
          <div className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium ${
                    active ? "bg-[#2563EB] text-white" : "text-blue-100"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="mt-2 flex w-full items-center gap-2 rounded-xl border border-white/20 px-3 py-2 text-xs font-semibold text-white"
            >
              <LogOut className="h-4 w-4" />
              Ganti Akun / Keluar
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
