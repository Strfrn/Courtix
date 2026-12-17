"use client";

import { useState } from "react";
import Link from "next/link";
import { Trophy, PlusCircle, CheckCircle2, Calendar, Users } from "lucide-react";
import type { SportEvent, Venue } from "@/types/courtix";
import { formatRupiah } from "@/lib/format";

export function MitraEventsClient({
  venue,
  initialEvents,
  defaultDate,
}: {
  venue: Venue;
  initialEvents: SportEvent[];
  defaultDate: string;
}) {
  const [events, setEvents] = useState<SportEvent[]>(initialEvents);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [timeRange, setTimeRange] = useState("15:00 - 20:00");
  const [entryFee, setEntryFee] = useState(150000);
  const [maxParticipants, setMaxParticipants] = useState(24);
  const [prizePool, setPrizePool] = useState("Total Hadiah Rp 3.000.000 + Trofi");
  const [description, setDescription] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      const res = await fetch("/api/mitra/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          date,
          timeRange,
          entryFee: Number(entryFee),
          maxParticipants: Number(maxParticipants),
          prizePool,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat event mitra");
        return;
      }

      setEvents((prev) => [data.event, ...prev]);
      setSuccessMsg(
        `Event "${data.event.title}" berhasil dipublikasikan! Kini sudah tampil di halaman Event sisi pemain.`
      );
      setTitle("");
      setDescription("");
    } catch {
      setError("Gagal menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
          <Trophy className="h-3.5 w-3.5" />
          Manajemen Event Mitra
        </div>
        <h1 className="mt-2 text-xl font-bold text-[#1B365D] sm:text-2xl">
          Event & Turnamen di {venue.name}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Buat turnamen atau fun games di venue Anda agar langsung dipasarkan ke seluruh pemain di aplikasi Courtix.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs font-medium text-[#0F766E]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {successMsg}
          </span>
          <Link href="/events" className="font-bold underline">
            Lihat di Halaman Pemain →
          </Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Create Event Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center gap-2 text-[#1B365D]">
            <PlusCircle className="h-5 w-5 text-[#0F766E]" />
            <h2 className="text-base font-bold">Buat Event Mitra Baru</h2>
          </div>

          <form onSubmit={handleCreateEvent} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Judul Turnamen / Fun Games
              </label>
              <input
                type="text"
                required
                minLength={4}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Senayan Weekend Fun Badminton"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tanggal
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Jam Acara
                </label>
                <input
                  type="text"
                  required
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  placeholder="15:00 - 20:00"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#0F766E] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Biaya Tiket (Rp)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  step={5000}
                  value={entryFee}
                  onChange={(e) => setEntryFee(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Kuota Maksimal
                </label>
                <input
                  type="number"
                  required
                  min={4}
                  max={128}
                  value={maxParticipants}
                  onChange={(e) => setMaxParticipants(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#0F766E] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Hadiah / Benefit
              </label>
              <input
                type="text"
                required
                value={prizePool}
                onChange={(e) => setPrizePool(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Deskripsi Singkat
              </label>
              <textarea
                required
                minLength={10}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Format pertandingan, kategori peserta, dan fasilitas..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#0F766E] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[#0F766E] py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-60"
            >
              {busy ? "Mempublikasikan..." : "Publikasikan Event Mitra"}
            </button>
          </form>
        </div>

        {/* Event List */}
        <div className="space-y-4 lg:col-span-3">
          {events.map((evt) => (
            <div
              key={evt.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#2563EB]">
                  {evt.hostType === "VENUE_HOSTED"
                    ? "Event Mitra"
                    : "Kemitraan Courtix"}
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  {evt.sport}
                </span>
              </div>
              <h3 className="mt-2.5 text-base font-bold text-[#1B365D]">
                {evt.title}
              </h3>
              <p className="mt-1 text-xs text-slate-600">{evt.description}</p>
              <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#2563EB]" />
                  {evt.date} ({evt.timeRange})
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-[#0F766E]" />
                  {evt.registeredCount} / {evt.maxParticipants} peserta
                </span>
                <span className="ml-auto font-bold text-[#0F766E]">
                  {formatRupiah(evt.entryFee)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
