import type { SportType } from "@/types/courtix";
import { getDb } from "./db";
import { getVenueAvailability } from "./locks";
import { formatRupiah } from "./format";

export interface ParsedBookingIntent {
  sports: SportType[];
  district: string | null;
  date: string;
  minHour: number;
  maxHour: number;
  maxPrice: number | null;
  timeLabel: string;
}

export interface AiSlotRecommendation {
  venueId: string;
  venueName: string;
  sport: SportType;
  district: string;
  courtId: string;
  courtName: string;
  date: string;
  timeSlot: string;
  finalPrice: number;
  basePrice: number;
  promoLabel: string | null;
}

export interface AiSearchResponse {
  mode: "GEMINI_GROUNDED" | "LOCAL_NLP_GROUNDED";
  parsedIntent: ParsedBookingIntent;
  summary: string;
  recommendations: AiSlotRecommendation[];
}

function offsetDateStr(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function parseIntentLocally(query: string): ParsedBookingIntent {
  const q = query.toLowerCase();

  // Sports detection (supports multiple sports like "padel atau badminton")
  const sports: SportType[] = [];
  if (/(badminton|bulu\s*tangkis|bultang|tepok\s*bulu)/.test(q)) {
    sports.push("Bulu Tangkis");
  }
  if (/padel/.test(q)) {
    sports.push("Padel");
  }
  if (/futsal/.test(q)) {
    sports.push("Futsal");
  }
  if (/(mini\s*soccer|minisoccer|sepak\s*bola)/.test(q)) {
    sports.push("Mini Soccer");
  }

  // District detection
  let district: string | null = null;
  if (/(jaksel|jakarta selatan|kemang|tebet|cilandak)/.test(q)) {
    district = "Jakarta Selatan";
  } else if (/(jakpus|jakarta pusat|senayan|tanah abang)/.test(q)) {
    district = "Jakarta Pusat";
  }

  // Date detection
  let date = offsetDateStr(0);
  if (/lusa/.test(q)) {
    date = offsetDateStr(2);
  } else if (/besok/.test(q)) {
    date = offsetDateStr(1);
  } else {
    const isoMatch = q.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
    if (isoMatch) date = isoMatch[1];
  }

  // Time window detection
  let minHour = 8;
  let maxHour = 21;
  let timeLabel = "Semua Jam (08:00 - 21:00)";
  if (/pagi/.test(q)) {
    minHour = 8;
    maxHour = 11;
    timeLabel = "Pagi (08:00 - 11:00)";
  } else if (/siang/.test(q)) {
    minHour = 12;
    maxHour = 15;
    timeLabel = "Siang (12:00 - 15:00)";
  } else if (/sore/.test(q)) {
    minHour = 16;
    maxHour = 17;
    timeLabel = "Sore (16:00 - 17:00)";
  } else if (/(malam|malem)/.test(q)) {
    minHour = 18;
    maxHour = 21;
    timeLabel = "Malam (18:00 - 21:00)";
  }

  // Max price detection (e.g., "180rb", "180 ribu", "180k", "180.000")
  let maxPrice: number | null = null;
  const rbMatch = q.match(/(\d+(?:[.,]\d+)?)\s*(?:rb|ribu|k)\b/);
  if (rbMatch) {
    maxPrice = Math.round(Number(rbMatch[1].replace(",", ".")) * 1000);
  } else {
    const fullMatch = q.match(/(?:dibawah|di bawah|maks|max|under|<)\s*(?:rp\.?\s*)?(\d{2,3}(?:\.\d{3})+|\d{5,7})/);
    if (fullMatch) {
      maxPrice = Number(fullMatch[1].replace(/\./g, ""));
    }
  }

  return {
    sports,
    district,
    date,
    minHour,
    maxHour,
    maxPrice,
    timeLabel,
  };
}

async function tryParseWithGemini(
  query: string
): Promise<ParsedBookingIntent | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const today = offsetDateStr(0);
  const prompt = `Ekstrak niat pencarian lapangan olahraga di Jakarta dari kalimat berikut ke JSON valid.
Hari ini: ${today}.
Cabang olahraga valid: "Bulu Tangkis", "Padel", "Futsal", "Mini Soccer".
District valid: "Jakarta Selatan", "Jakarta Pusat", atau null.
Output JSON persis dengan skema:
{"sports":[],"district":null,"date":"YYYY-MM-DD","minHour":8,"maxHour":21,"maxPrice":null,"timeLabel":"..."}
Kalimat pengguna: "${query}"`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;
    const parsed = JSON.parse(rawText) as Partial<ParsedBookingIntent>;
    const validSports: SportType[] = [
      "Bulu Tangkis",
      "Padel",
      "Futsal",
      "Mini Soccer",
    ];
    return {
      sports: Array.isArray(parsed.sports)
        ? parsed.sports.filter((s): s is SportType => validSports.includes(s))
        : [],
      district: parsed.district || null,
      date: parsed.date || today,
      minHour: typeof parsed.minHour === "number" ? parsed.minHour : 8,
      maxHour: typeof parsed.maxHour === "number" ? parsed.maxHour : 21,
      maxPrice: typeof parsed.maxPrice === "number" ? parsed.maxPrice : null,
      timeLabel: parsed.timeLabel || "Sesuai Permintaan",
    };
  } catch {
    return null;
  }
}

export async function runGroundedAiSearch(
  query: string
): Promise<AiSearchResponse> {
  const geminiIntent = await tryParseWithGemini(query);
  const mode: AiSearchResponse["mode"] = geminiIntent
    ? "GEMINI_GROUNDED"
    : "LOCAL_NLP_GROUNDED";
  const intent = geminiIntent ?? parseIntentLocally(query);

  const db = getDb();
  const candidates: AiSlotRecommendation[] = [];

  for (const venue of db.venues) {
    if (intent.sports.length > 0 && !intent.sports.includes(venue.sport)) {
      continue;
    }
    if (intent.district && venue.district !== intent.district) {
      continue;
    }

    const courts = getVenueAvailability(db, venue, intent.date);
    for (const court of courts) {
      for (const slot of court.slots) {
        if (slot.status !== "AVAILABLE") continue;
        if (slot.hour < intent.minHour || slot.hour > intent.maxHour) continue;
        if (intent.maxPrice !== null && slot.finalPrice > intent.maxPrice) {
          continue;
        }
        candidates.push({
          venueId: venue.id,
          venueName: venue.name,
          sport: venue.sport,
          district: venue.district,
          courtId: court.courtId,
          courtName: court.courtName,
          date: intent.date,
          timeSlot: slot.timeSlot,
          finalPrice: slot.finalPrice,
          basePrice: slot.basePrice,
          promoLabel: slot.promoLabel,
        });
      }
    }
  }

  candidates.sort((a, b) => {
    if (a.finalPrice !== b.finalPrice) return a.finalPrice - b.finalPrice;
    return a.timeSlot.localeCompare(b.timeSlot);
  });

  const top = candidates.slice(0, 8);
  const sportLabel =
    intent.sports.length > 0 ? intent.sports.join(" / ") : "Semua Cabang";
  const locLabel = intent.district || "Semua Lokasi Jakarta";
  const priceLabel =
    intent.maxPrice !== null
      ? `maksimal ${formatRupiah(intent.maxPrice)}`
      : "semua tarif";

  const summary =
    top.length > 0
      ? `Ditemukan ${candidates.length} slot tersedia untuk ${sportLabel} di ${locLabel} (${intent.date}, ${intent.timeLabel}, ${priceLabel}). Menampilkan ${top.length} rekomendasi terbaik yang terverifikasi real-time.`
      : `Tidak ada slot tersedia untuk ${sportLabel} di ${locLabel} (${intent.date}, ${intent.timeLabel}, ${priceLabel}). Coba perluas lokasi, jam, atau batas harga.`;

  return {
    mode,
    parsedIntent: intent,
    summary,
    recommendations: top,
  };
}
