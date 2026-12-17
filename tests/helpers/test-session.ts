import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { vi } from "vitest";
import { COOKIE_NAME, signToken } from "@/lib/jwt";
import { resetDb } from "@/lib/db";
import type { SafeUser } from "@/types/courtix";

let activeSessionToken: string | undefined;
const queuedTokens: Array<string | undefined> = [];

vi.mock("next/headers", () => ({
  cookies: vi.fn(() => {
    const token =
      queuedTokens.length > 0 ? queuedTokens.shift() : activeSessionToken;
    return Promise.resolve({
      get: (name: string) =>
        name === COOKIE_NAME && token ? { name, value: token } : undefined,
      set: (name: string, value: string) => {
        if (name === COOKIE_NAME) {
          activeSessionToken = value;
        }
      },
      delete: (name: string) => {
        if (name === COOKIE_NAME) {
          activeSessionToken = undefined;
        }
      },
    });
  }),
}));

export function setSessionToken(token: string | undefined): void {
  queuedTokens.length = 0;
  activeSessionToken = token;
}

export function clearSessionToken(): void {
  queuedTokens.length = 0;
  activeSessionToken = undefined;
}

export function queueSessionTokens(tokens: Array<string | undefined>): void {
  queuedTokens.push(...tokens);
}

export async function loginAsUser(user: SafeUser): Promise<string> {
  const token = await signToken(user);
  setSessionToken(token);
  return token;
}

export function applyResponseCookies(response: NextResponse): string | undefined {
  const token = response.cookies.get(COOKIE_NAME)?.value;
  if (token) {
    setSessionToken(token);
  }
  return token;
}

export function getFutureDateString(offsetDays = 2): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function resetTestDatabase(): void {
  clearSessionToken();
  resetDb();
}

export function cleanupTestDatabaseFile(): void {
  clearSessionToken();
  const dbPath = path.join(process.cwd(), "data", "courtix-db.json");
  if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
  }
}

export function createJsonRequest(
  urlPath: string,
  method: "GET" | "POST" | "DELETE" | "PATCH" = "POST",
  body?: unknown,
  headers?: Record<string, string>
): NextRequest {
  const url = urlPath.startsWith("http")
    ? urlPath
    : `http://localhost:3000${urlPath}`;
  return new NextRequest(url, {
    method,
    headers: {
      "content-type": "application/json",
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

export function createRawRequest(
  urlPath: string,
  rawBody: string,
  headers?: Record<string, string>
): NextRequest {
  const url = urlPath.startsWith("http")
    ? urlPath
    : `http://localhost:3000${urlPath}`;
  return new NextRequest(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...headers,
    },
    body: rawBody,
  });
}
