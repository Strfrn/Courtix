"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Search,
  MapPin,
  Star,
  Clock,
  ArrowRight,
  SlidersHorizontal,
  Send,
} from "lucide-react";
import type { Venue } from "@/types/courtix";
import type { AiSearchResponse } from "@/lib/ai-search";
import { formatRupiah } from "@/lib/format";

const SPORTS = ["Semua", "Bulu Tangkis", "Padel", "Futsal", "Mini Soccer"];
const QUICK_PROMPTS = [
  "cari padel atau badminton Jakarta Selatan malam ini di bawah 180rb",
  "futsal Jakarta Selatan hari ini malam",
  "badminton Jakarta Pusat besok siang",
];

export function ExploreClient({
  venues,
  defaultDate,
}: {
  venues: Venue[];
  defaultDate: string;
}) {
  // Manual filters
  const [sport, setSport] = useState("Semua");
  const [district, setDistrict] = useState("Semua");
  const [date, setDate] = useState(defaultDate);
  const [maxPrice, setMaxPrice] = useState<string>("all");

  // AI Search state
  const [aiQuery, setAiQuery] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AiSearchResponse | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  async function handleAiSearch(queryText: string) {
    const trimmed = queryText.trim();
    if (trimmed.length < 2) return;
    setAiError(null);
    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || "Pencarian AI gagal");
      } else {
        setAiResult(data);
      }
    } catch {
      setAiError("Gagal terhubung ke layanan AI Orchestrator.");
    } finally {
      setAiLoading(false);
    }
  }

  const filteredVenues = venues.filter((v) => {
    if (sport !== "Semua" && v.sport !== sport) return false;
    if (district !== "Semua" && v.district !== district) return false;
    if (maxPrice !== "all") {
      const limit = Number(maxPrice);
      const minCourtPrice = Math.min(...v.courts.map((c) => c.offPeakPrice));
      if (minCourtPrice > limit) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* AI Conversational Booking Bar */}
      <div className="rounded-2xl bg-gradient-to-br from-[#1B365D] via-[#1E3A8A] to-[#0F766E] p-5 text-white shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-teal-200">
            <Sparkles className="h-3.5 w-3.5" />
            AI Conversational Booking (Real-Time Grounded)
          </div>
          <Link
            href="/events"
            className="text-xs font-semibold text-blue-100 underline decoration-white/40 underline-offset-4 hover:text-white"
          >
            Lihat Event & Fun Games
          </Link>
        </div>

        <h1 className="mt-2.5 text-xl font-bold sm:text-2xl">
          Mau main olahraga apa hari ini?
        </h1>
        <p className="mt-1 text-xs text-blue-100 sm:text-sm">
          Ketik kebutuhanmu dalam bahasa sehari-hari. AI Courtix langsung mencocokkan slot kosong lintas venue tanpa halusinasi.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAiSearch(aiQuery);
          }}
          className="mt-4 flex flex-col gap-2.5 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
              placeholder='Contoh: "cari padel atau badminton Jakarta Selatan malam ini di bawah 180rb"'
              className="w-full rounded-xl bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-300"
            />
          </div>
          <button
            type="submit"
            disabled={aiLoading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {aiLoading ? "Mencari..." : "Tanya AI"}
          </button>
        </form>

        {/* Quick Examples */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-blue-200">Coba:</span>
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setAiQuery(q);
                handleAiSearch(q);
              }}
              className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] text-white transition hover:bg-white/20"
            >
              {q}
            </button>
          ))}
        </div>

        {aiError && (
          <div className="mt-4 rounded-xl bg-red-500/20 px-4 py-2.5 text-xs text-red-100">
            {aiError}
          </div>
        )}

        {/* AI Grounded Recommendations */}
        {aiResult && (
          <div className="mt-5 rounded-2xl bg-white p-4 text-slate-900 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-bold text-[#0F766E]">
                  Hasil Rekomendasi AI ({aiResult.mode === "GEMINI_GROUNDED" ? "Gemini API + DB Grounding" : "Smart NLP + DB Grounding"})
                </p>
                <p className="mt-0.5 text-xs text-slate-600">{aiResult.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => setAiResult(null)}
                className="text-xs font-semibold text-slate-400 hover:text-slate-700"
              >
                Tutup
              </button>
            </div>

            {aiResult.recommendations.length > 0 && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {aiResult.recommendations.map((rec) => (
                  <Link
                    key={`${rec.courtId}-${rec.timeSlot}`}
                    href={`/venues/${rec.venueId}?date=${rec.date}&court=${rec.courtId}&slot=${rec.timeSlot}`}
                    className="group rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition hover:border-[#2563EB] hover:bg-blue-50/40"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-[#2563EB]">
                        {rec.sport}
                      </span>
                      <span className="text-xs font-bold text-[#0F766E]">
                        {rec.timeSlot} WIB
                      </span>
                    </div>
                    <p className="mt-2 truncate text-xs font-bold text-[#1B365D]">
                      {rec.venueName}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {rec.courtName}
                    </p>
                    <div className="mt-2 flex items-center justify-between border-t border-slate-200/70 pt-2">
                      <span className="text-xs font-extrabold text-[#1B365D]">
                        {formatRupiah(rec.finalPrice)}
                      </span>
                      <span className="text-[11px] font-semibold text-[#2563EB] group-hover:underline">
                        Pesan Slot →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Manual Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1B365D]">
          <SlidersHorizontal className="h-4 w-4 text-[#2563EB]" />
          Filter Manual Lintas Venue
        </div>

        <div className="flex flex-wrap gap-2">
          {SPORTS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSport(s)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                sport === s
                  ? "bg-[#1B365D] text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Lokasi / Wilayah
            </label>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
            >
              <option value="Semua">Semua Lokasi Jakarta</option>
              <option value="Jakarta Selatan">Jakarta Selatan</option>
              <option value="Jakarta Pusat">Jakarta Pusat</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Tanggal Main
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Maksimal Tarif Dasar (Off-Peak)
            </label>
            <select
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
            >
              <option value="all">Semua Rentang Harga</option>
              <option value="100000">Di bawah Rp 100.000/jam</option>
              <option value="180000">Di bawah Rp 180.000/jam</option>
              <option value="250000">Di bawah Rp 250.000/jam</option>
            </select>
          </div>
        </div>
      </div>

      {/* Venue Cards */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-[#1B365D] sm:text-lg">
          Daftar Venue Mitra ({filteredVenues.length} Ditemukan)
        </h2>
        <span className="text-xs text-slate-500">Tanggal pilih: {date}</span>
      </div>

      {filteredVenues.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Tidak ada venue yang sesuai filter saat ini. Coba ubah filter lokasi atau harga.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredVenues.map((venue) => {
            const minPrice = Math.min(...venue.courts.map((c) => c.offPeakPrice));
            const maxPriceVal = Math.max(...venue.courts.map((c) => c.peakPrice));
            return (
              <div
                key={venue.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#2563EB]/60"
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
                        Hingga {formatRupiah(maxPriceVal)}/jam
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    08:00 - 22:00 WIB
                  </span>
                  <Link
                    href={`/venues/${venue.id}?date=${date}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700"
                  >
                    Lihat Jadwal & Booking
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
