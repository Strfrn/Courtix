import { SignJWT, jwtVerify } from "jose";
import type { SafeUser } from "@/types/courtix";

export const COOKIE_NAME = "courtix_token";

function getSecretKey(): Uint8Array {
  const secret =
    process.env.JWT_SECRET || "courtix-dev-secret-change-in-production";
  return new TextEncoder().encode(secret);
}

export async function signToken(user: SafeUser): Promise<string> {
  return new SignJWT({
    sub: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    venueId: user.venueId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getSecretKey());
}

export async function verifyToken(token: string): Promise<SafeUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.sub || !payload.email || !payload.role || !payload.name) {
      return null;
    }
    return {
      id: String(payload.sub),
      name: String(payload.name),
      email: String(payload.email),
      role: payload.role as SafeUser["role"],
      venueId: payload.venueId ? String(payload.venueId) : undefined,
    };
  } catch {
    return null;
  }
}
