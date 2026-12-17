import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, verifyToken } from "@/lib/jwt";

const OWNER_ONLY_PAGE_PREFIXES = [
  { prefix: "/mitra/finance", key: "finance" },
  { prefix: "/mitra/ai", key: "ai" },
  { prefix: "/mitra/events", key: "events" },
];

const OWNER_ONLY_API_PREFIXES = [
  "/api/mitra/finance",
  "/api/mitra/ai",
  "/api/mitra/events",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(COOKIE_NAME)?.value;
  const user = token ? await verifyToken(token) : null;

  // Protect /mitra/* pages
  if (pathname.startsWith("/mitra")) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (user.role === "PLAYER") {
      return NextResponse.redirect(new URL("/explore", request.url));
    }
    const deniedMatch = OWNER_ONLY_PAGE_PREFIXES.find((r) =>
      pathname.startsWith(r.prefix)
    );
    if (deniedMatch && user.role !== "VENUE_OWNER") {
      return NextResponse.redirect(
        new URL(`/mitra?denied=${deniedMatch.key}`, request.url)
      );
    }
  }

  // Protect /api/mitra/* routes
  if (pathname.startsWith("/api/mitra")) {
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role === "PLAYER") {
      return NextResponse.json(
        { error: "Forbidden: hanya untuk Mitra Pengelola" },
        { status: 403 }
      );
    }
    const isOwnerOnlyApi = OWNER_ONLY_API_PREFIXES.some((p) =>
      pathname.startsWith(p)
    );
    if (isOwnerOnlyApi && user.role !== "VENUE_OWNER") {
      return NextResponse.json(
        {
          error:
            "Forbidden (RBAC): Fitur ini hanya dapat diakses oleh Pemilik Venue (VENUE_OWNER).",
        },
        { status: 403 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/mitra/:path*", "/api/mitra/:path*"],
};
