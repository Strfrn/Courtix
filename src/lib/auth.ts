import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import type { SafeUser, User } from "@/types/courtix";
import { COOKIE_NAME, signToken, verifyToken } from "./jwt";

export { COOKIE_NAME, signToken, verifyToken };

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    venueId: user.venueId,
  };
}

export async function getSessionUser(): Promise<SafeUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}
