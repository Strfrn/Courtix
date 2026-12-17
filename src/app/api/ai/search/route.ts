import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runGroundedAiSearch } from "@/lib/ai-search";

const searchSchema = z.object({
  query: z.string().trim().min(2, "Masukkan kata kunci pencarian minimal 2 karakter"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = searchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Query tidak valid" },
        { status: 400 }
      );
    }

    const result = await runGroundedAiSearch(parsed.data.query);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses pencarian AI" },
      { status: 500 }
    );
  }
}
