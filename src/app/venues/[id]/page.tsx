import { notFound } from "next/navigation";
import { getDb, saveDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getVenueAvailability, pruneExpiredLocks } from "@/lib/locks";
import { PlayerLayout } from "@/components/PlayerLayout";
import { VenueBookingClient } from "@/components/VenueBookingClient";

export const dynamic = "force-dynamic";

export default async function VenueDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ date?: string; court?: string; slot?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await getSessionUser();

  const db = getDb();
  if (pruneExpiredLocks(db)) {
    saveDb(db);
  }

  const venue = db.venues.find((v) => v.id === id);
  if (!venue) {
    notFound();
  }

  const initialDate = sp.date || new Date().toISOString().slice(0, 10);
  const initialCourts = getVenueAvailability(db, venue, initialDate);

  return (
    <PlayerLayout user={user}>
      <VenueBookingClient
        venue={venue}
        initialDate={initialDate}
        initialCourts={initialCourts}
        user={user}
        preselectCourtId={sp.court}
        preselectSlot={sp.slot}
      />
    </PlayerLayout>
  );
}
