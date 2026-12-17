import { redirect } from "next/navigation";
import { requireMitraContext } from "@/lib/mitra-context";
import { MitraLayout } from "@/components/MitraLayout";
import { MitraEventsClient } from "@/components/MitraEventsClient";

export const dynamic = "force-dynamic";

export default async function MitraEventsPage() {
  const { user, db, venue } = await requireMitraContext();
  if (user.role !== "VENUE_OWNER") {
    redirect("/mitra?denied=events");
  }

  const venueEvents = db.events.filter((e) => e.venueId === venue.id);
  const nextWeek = new Date(Date.now() + 7 * 86400000)
    .toISOString()
    .slice(0, 10);

  return (
    <MitraLayout user={user} venueName={venue.name}>
      <MitraEventsClient
        venue={venue}
        initialEvents={venueEvents}
        defaultDate={nextWeek}
      />
    </MitraLayout>
  );
}
