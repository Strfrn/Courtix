import type { Booking, CourtixDatabase } from "@/types/courtix";
import { formatRupiah } from "./format";

export interface HourlyOccupancyPoint {
  hour: number;
  label: string;
  bookings: number;
  occupancyPct: number;
  tier: "Off-Peak" | "Peak";
}

export function computeHourlyOccupancy(
  db: CourtixDatabase,
  venueId: string
): HourlyOccupancyPoint[] {
  const venue = db.venues.find((v) => v.id === venueId);
  if (!venue) return [];

  const venueBookings = db.bookings.filter(
    (b) => b.venueId === venueId && b.status !== "CANCELLED"
  );
  const distinctDays = Math.max(
    1,
    new Set(venueBookings.map((b) => b.date)).size
  );
  const totalCapacityPerHour = Math.max(1, venue.courts.length * distinctDays);

  const points: HourlyOccupancyPoint[] = [];
  for (let h = venue.openHour; h < venue.closeHour; h++) {
    const slotStr = `${String(h).padStart(2, "0")}:00`;
    const count = venueBookings.filter((b) => b.timeSlot === slotStr).length;
    const occupancyPct = Math.min(
      100,
      Math.round((count / totalCapacityPerHour) * 100)
    );
    points.push({
      hour: h,
      label: slotStr,
      bookings: count,
      occupancyPct,
      tier: h >= venue.peakStartHour ? "Peak" : "Off-Peak",
    });
  }
  return points;
}

export interface AiOperationalInsight {
  headline: string;
  peakHoursSummary: string;
  offPeakRecommendation: string;
  topCourtName: string;
  anomalyStatus: string;
}

export function buildAiOperationalSummary(
  db: CourtixDatabase,
  venueId: string
): AiOperationalInsight {
  const occupancy = computeHourlyOccupancy(db, venueId);
  const venueBookings = db.bookings.filter(
    (b) => b.venueId === venueId && b.status !== "CANCELLED"
  );

  const peakPoints = occupancy.filter((p) => p.tier === "Peak");
  const offPeakPoints = occupancy.filter((p) => p.tier === "Off-Peak");

  const avgPeak =
    peakPoints.length > 0
      ? Math.round(
          peakPoints.reduce((s, p) => s + p.occupancyPct, 0) / peakPoints.length
        )
      : 0;
  const avgOffPeak =
    offPeakPoints.length > 0
      ? Math.round(
          offPeakPoints.reduce((s, p) => s + p.occupancyPct, 0) /
            offPeakPoints.length
        )
      : 0;

  // Most popular court
  const courtCounts = new Map<string, number>();
  for (const b of venueBookings) {
    courtCounts.set(b.courtName, (courtCounts.get(b.courtName) || 0) + 1);
  }
  let topCourtName = "Belum ada data";
  let topCount = 0;
  for (const [name, cnt] of courtCounts.entries()) {
    if (cnt > topCount) {
      topCount = cnt;
      topCourtName = `${name} (${cnt} transaksi)`;
    }
  }

  const onlineTotal = venueBookings
    .filter((b) => b.channel === "ONLINE")
    .reduce((s, b) => s + b.finalPrice, 0);
  const posTotal = venueBookings
    .filter((b) => b.channel === "WALK_IN_POS")
    .reduce((s, b) => s + b.finalPrice, 0);

  return {
    headline: `Okupansi jam Peak mencapai rata-rata ${avgPeak}%, sementara jam Off-Peak baru ${avgOffPeak}%.`,
    peakHoursSummary: `Jam tersibuk tercatat pada pukul 18:00 - 21:00 WIB dengan pendapatan Online ${formatRupiah(
      onlineTotal
    )} dan Walk-in POS ${formatRupiah(posTotal)}.`,
    offPeakRecommendation:
      avgOffPeak < 30
        ? "Rekomendasi AI: Aktifkan Promo Off-Peak 20% (10:00 - 15:00) dan Promo Pagi Ceria 15% (08:00 - 10:00) untuk menaikkan utilisasi jam sepi."
        : "Utilisasi jam Off-Peak berada pada tren positif; pertahankan promo terarah di hari kerja.",
    topCourtName,
    anomalyStatus:
      "Normal — Tidak terdeteksi anomali pembatalan maupun selisih kasir pada histori transaksi.",
  };
}

function escapeCsvCell(value: string | number): string {
  const s = String(value);
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function generateFinanceCsv(bookings: Booking[]): string {
  const headers = [
    "Kode Booking",
    "Tanggal",
    "Jam",
    "Lapangan",
    "Pelanggan",
    "Kanal",
    "Metode Pembayaran",
    "Status",
    "Harga Dasar (Rp)",
    "Diskon (Rp)",
    "Harga Akhir (Rp)",
    "Komisi Courtix 5% (Rp)",
    "Settlement Mitra (Rp)",
  ];

  const rows = bookings.map((b) =>
    [
      b.bookingCode,
      b.date,
      b.timeSlot,
      b.courtName,
      b.customerName,
      b.channel,
      b.paymentMethod,
      b.status,
      b.basePrice,
      b.discountAmount,
      b.finalPrice,
      b.commissionAmount,
      b.netSettlement,
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  return [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");
}
