"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Trophy,
  Calendar,
  MapPin,
  Users,
  X,
  CheckCircle2,
} from "lucide-react";
import type { EventRegistration, SafeUser, SportEvent } from "@/types/courtix";
import { formatRupiah } from "@/lib/format";
import { QrCodeSvg } from "./QrCodeSvg";

export function EventsClient({
  initialEvents,
  user,
}: {
  initialEvents: SportEvent[];
  user: SafeUser | null;
}) {
  const [events, setEvents] = useState<SportEvent[]>(initialEvents);
  const [filterHost, setFilterHost] = useState<string>("ALL");

  const [activeEvent, setActiveEvent] = useState<SportEvent | null>(null);
  const [participantName, setParticipantName] = useState(user?.name || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issuedTicket, setIssuedTicket] = useState<{
    registration: EventRegistration;
    event: SportEvent;
  } | null>(null);

  const visibleEvents = events.filter((e) =>
    filterHost === "ALL" ? true : e.hostType === filterHost
  );

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!activeEvent) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/events/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: activeEvent.id,
          participantName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mendaftar event");
        return;
      }

      setEvents((prev) =>
        prev.map((ev) => (ev.id === data.event.id ? data.event : ev))
      );
      setIssuedTicket({
        registration: data.registration,
        event: data.event,
      });
      setActiveEvent(null);
    } catch {
      setError("Koneksi ke server gagal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#1B365D] sm:text-2xl">
            Event Olahraga, Turnamen & Fun Games
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ikuti event resmi dari Courtix maupun turnamen yang diselenggarakan langsung oleh mitra venue.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: "ALL", label: "Semua Event" },
            { id: "PLATFORM_HOSTED", label: "Event Resmi Courtix" },
            { id: "VENUE_HOSTED", label: "Event Mitra" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterHost(f.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filterHost === f.id
                  ? "bg-[#1B365D] text-white"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Newly Issued Participant Ticket Banner */}
      {issuedTicket && (
        <div className="rounded-2xl border-2 border-[#0F766E] bg-white p-5 shadow-md">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
                <CheckCircle2 className="h-4 w-4" />
                Pendaftaran Event Berhasil!
              </div>
              <h2 className="mt-2 text-lg font-extrabold text-[#1B365D]">
                Tiket Peserta: {issuedTicket.registration.ticketCode}
              </h2>
              <p className="text-sm text-slate-700">
                {issuedTicket.event.title} —{" "}
                <strong>{issuedTicket.registration.participantName}</strong>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {issuedTicket.event.venueName} • {issuedTicket.event.date} (
                {issuedTicket.event.timeRange})
              </p>
            </div>
            <div className="flex flex-col items-center">
              <QrCodeSvg value={issuedTicket.registration.ticketCode} size={116} />
              <Link
                href="/tickets"
                className="mt-2 text-xs font-bold text-[#2563EB] hover:underline"
              >
                Lihat di Tiket Saya →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Event Cards */}
      <div className="grid gap-5 md:grid-cols-3">
        {visibleEvents.map((evt) => {
          const isPlatform = evt.hostType === "PLATFORM_HOSTED";
          const pct = Math.min(
            100,
            Math.round((evt.registeredCount / evt.maxParticipants) * 100)
          );
          const isFull = evt.registeredCount >= evt.maxParticipants;

          return (
            <div
              key={evt.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                      isPlatform
                        ? "bg-teal-50 text-[#0F766E]"
                        : "bg-blue-50 text-[#2563EB]"
                    }`}
                  >
                    {isPlatform ? "Event Resmi Courtix" : "Event Mitra"}
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    {evt.sport}
                  </span>
                </div>

                <h2 className="mt-3 text-base font-bold text-[#1B365D]">
                  {evt.title}
                </h2>
                <p className="mt-1 text-[11px] font-medium text-slate-500">
                  Penyelenggara: {evt.organizerName}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {evt.description}
                </p>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-[#0F766E]" />
                    {evt.venueName}
                  </p>
                  <p className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-[#2563EB]" />
                    {evt.date} ({evt.timeRange})
                  </p>
                  <p className="flex items-center gap-2">
                    <Trophy className="h-3.5 w-3.5 text-amber-600" />
                    {evt.prizePool}
                  </p>
                </div>

                <div className="mt-4">
                  <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-600">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      Kuota Peserta
                    </span>
                    <span>
                      {evt.registeredCount} / {evt.maxParticipants}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#0F766E] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                <div>
                  <p className="text-[10px] text-slate-500">Biaya Pendaftaran</p>
                  <p className="text-sm font-bold text-[#1B365D]">
                    {formatRupiah(evt.entryFee)}
                  </p>
                </div>

                {user ? (
                  <button
                    type="button"
                    disabled={isFull}
                    onClick={() => {
                      setError(null);
                      setParticipantName(user.name);
                      setActiveEvent(evt);
                    }}
                    className="rounded-xl bg-[#0F766E] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {isFull ? "Kuota Penuh" : "Daftar & Bayar"}
                  </button>
                ) : (
                  <Link
                    href="/login"
                    className="rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
                  >
                    Masuk untuk Daftar
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Registration Modal */}
      {activeEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0F766E]">
                  {activeEvent.hostType === "PLATFORM_HOSTED"
                    ? "Event Resmi Courtix"
                    : "Event Mitra"}
                </span>
                <h2 className="mt-2 text-lg font-bold text-[#1B365D]">
                  {activeEvent.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveEvent(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleRegister} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Peserta / Tim
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={participantName}
                  onChange={(e) => setParticipantName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0F766E] focus:outline-none"
                  placeholder="Nama lengkap atau nama tim"
                />
              </div>

              <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">Lokasi & Tanggal</span>
                  <span className="font-semibold text-[#1B365D]">
                    {activeEvent.date}
                  </span>
                </div>
                <div className="mt-1.5 flex justify-between">
                  <span className="text-slate-600">Total Bayar (QRIS)</span>
                  <span className="text-sm font-extrabold text-[#0F766E]">
                    {formatRupiah(activeEvent.entryFee)}
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveEvent(null)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 rounded-xl bg-[#0F766E] py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-800 disabled:opacity-60"
                >
                  {busy ? "Memproses..." : "Bayar QRIS & Terbitkan Tiket"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
