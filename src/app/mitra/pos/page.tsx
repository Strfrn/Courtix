import { requireMitraContext } from "@/lib/mitra-context";
import { getVenueAvailability, pruneExpiredLocks } from "@/lib/locks";
import { saveDb } from "@/lib/db";
import { MitraLayout } from "@/components/MitraLayout";
import { MitraPosClient } from "@/components/MitraPosClient";

export const dynamic = "force-dynamic";

export default async function MitraPosPage() {
  const { user, db, venue } = await requireMitraContext();
  if (pruneExpiredLocks(db)) {
    saveDb(db);
  }
  const today = new Date().toISOString().slice(0, 10);
  const initialCourts = getVenueAvailability(db, venue, today);
  const bookings = db.bookings.filter((b) => b.venueId === venue.id);

  return (
    <MitraLayout user={user} venueName={venue.name}>
      <MitraPosClient
        venue={venue}
        initialDate={today}
        initialCourts={initialCourts}
        initialBookings={bookings}
      />
    </MitraLayout>
  );
}
