"use client";

import { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from "recharts";
import {
  Sparkles,
  TrendingUp,
  CheckCircle2,
  Bot,
  Tag,
} from "lucide-react";
import type { PromoRule, Venue } from "@/types/courtix";
import type {
  AiOperationalInsight,
  HourlyOccupancyPoint,
} from "@/lib/analytics";
import { formatRupiah } from "@/lib/format";

export function MitraAiClient({
  venue,
  hourlyOccupancy,
  initialPromos,
  insight,
}: {
  venue: Venue;
  hourlyOccupancy: HourlyOccupancyPoint[];
  initialPromos: PromoRule[];
  insight: AiOperationalInsight;
}) {
  const [promos, setPromos] = useState<PromoRule[]>(initialPromos);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const sampleOffPeakPrice = venue.courts[0]?.offPeakPrice || 85000;

  async function handleTogglePromo(promo: PromoRule) {
    setBusyId(promo.id);
    setToast(null);
    try {
      const nextActive = !promo.active;
      const res = await fetch("/api/mitra/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ promoId: promo.id, active: nextActive }),
      });
      const data = await res.json();
      if (res.ok && data.promos) {
        setPromos(data.promos);
        setToast(
          nextActive
            ? `${promo.label} berhasil diterapkan! Harga slot jam ${promo.startHour}:00-${promo.endHour}:00 di aplikasi pemain otomatis terdiskon ${promo.discountPercent}%.`
            : `${promo.label} dinonaktifkan.`
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
          <Sparkles className="h-3.5 w-3.5" />
          AI Occupancy Forecasting & Dynamic Pricing
        </div>
        <h1 className="mt-2 text-xl font-bold text-[#1B365D] sm:text-2xl">
          Wawasan AI & Harga Dinamis — {venue.name}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Analisis okupansi per jam berbasis histori transaksi serta rekomendasi promo otomatis untuk memaksimalkan pendapatan pada jam sepi (off-peak).
        </p>
      </div>

      {toast && (
        <div className="flex items-start gap-2 rounded-2xl border border-teal-200 bg-teal-50 p-4 text-xs font-medium text-[#0F766E]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Hourly Occupancy Bar Chart (Recharts) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#2563EB]" />
            <h2 className="text-base font-bold text-[#1B365D]">
              Grafik Okupansi Lapangan per Jam (%)
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 text-[#0F766E]">
              <span className="h-3 w-3 rounded bg-[#0F766E]" />
              Off-Peak (08:00 - 16:00)
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#1B365D]">
              <span className="h-3 w-3 rounded bg-[#1B365D]" />
              Peak (17:00 - 21:00)
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={hourlyOccupancy}
              margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#475569" }}
              />
              <YAxis
                unit="%"
                domain={[0, 100]}
                tick={{ fontSize: 11, fill: "#475569" }}
              />
              <Tooltip
                formatter={(value) => [`${value}% Okupansi`, "Tingkat Terisi"]}
                contentStyle={{
                  borderRadius: "12px",
                  borderColor: "#E2E8F0",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="occupancyPct" radius={[6, 6, 0, 0]}>
                {hourlyOccupancy.map((entry) => (
                  <Cell
                    key={entry.label}
                    fill={entry.tier === "Peak" ? "#1B365D" : "#0F766E"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Dynamic Pricing + AI Operational Assistant */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <Tag className="h-5 w-5 text-[#0F766E]" />
            <h2 className="text-base font-bold text-[#1B365D]">
              Rekomendasi AI Dynamic Pricing
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Aktifkan promo jam sepi untuk memperbarui tarif slot di aplikasi pemain secara otomatis.
          </p>

          <div className="mt-4 space-y-3">
            {promos.map((pr) => {
              const discounted = Math.round(
                sampleOffPeakPrice * (1 - pr.discountPercent / 100)
              );
              return (
                <div
                  key={pr.id}
                  className={`rounded-xl border p-4 transition ${
                    pr.active
                      ? "border-[#0F766E] bg-teal-50/50"
                      : "border-slate-200 bg-slate-50/70"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#1B365D]">
                        {pr.label}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        Jam berlaku: {String(pr.startHour).padStart(2, "0")}:00 -{" "}
                        {String(pr.endHour).padStart(2, "0")}:00 WIB • Diskon{" "}
                        <strong>{pr.discountPercent}%</strong>
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        Simulasi tarif (Lapangan A):{" "}
                        <span className="line-through text-slate-400">
                          {formatRupiah(sampleOffPeakPrice)}
                        </span>{" "}
                        →{" "}
                        <strong className="text-[#0F766E]">
                          {formatRupiah(discounted)}/jam
                        </strong>
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === pr.id}
                      onClick={() => handleTogglePromo(pr)}
                      className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition disabled:opacity-60 ${
                        pr.active
                          ? "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                          : "bg-[#0F766E] text-white hover:bg-teal-800"
                      }`}
                    >
                      {busyId === pr.id
                        ? "Memproses..."
                        : pr.active
                        ? "Nonaktifkan Promo"
                        : "Terapkan Promo"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* AI Operational Assistant */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-[#2563EB]" />
            <h2 className="text-base font-bold text-[#1B365D]">
              Ringkasan AI Operational Assistant
            </h2>
          </div>

          <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-700 sm:text-sm">
            <div className="rounded-xl bg-blue-50/70 p-3.5">
              <p className="font-bold text-[#1B365D]">Performa Okupansi</p>
              <p className="mt-0.5">{insight.headline}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="font-bold text-[#1B365D]">Pola Pendapatan & Lapangan Terlaris</p>
              <p className="mt-0.5">{insight.peakHoursSummary}</p>
              <p className="mt-1 font-semibold text-[#2563EB]">
                Lapangan Terlaris: {insight.topCourtName}
              </p>
            </div>
            <div className="rounded-xl bg-teal-50/60 p-3.5">
              <p className="font-bold text-[#0F766E]">Saran Aksi & Deteksi Anomali</p>
              <p className="mt-0.5">{insight.offPeakRecommendation}</p>
              <p className="mt-1 text-xs text-slate-600">{insight.anomalyStatus}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
