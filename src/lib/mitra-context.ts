import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function requireMitraContext() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role === "PLAYER") {
    redirect("/explore");
  }
  const db = getDb();
  const venueId = user.venueId || "venue-1";
  const venue = db.venues.find((v) => v.id === venueId) || db.venues[0];
  return { user, db, venue };
}
