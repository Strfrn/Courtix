import { redirect } from "next/navigation";
import { requireMitraContext } from "@/lib/mitra-context";
import {
  buildAiOperationalSummary,
  computeHourlyOccupancy,
} from "@/lib/analytics";
import { MitraLayout } from "@/components/MitraLayout";
import { MitraAiClient } from "@/components/MitraAiClient";

export const dynamic = "force-dynamic";

export default async function MitraAiPage() {
  const { user, db, venue } = await requireMitraContext();
  if (user.role !== "VENUE_OWNER") {
    redirect("/mitra?denied=ai");
  }

  const hourlyOccupancy = computeHourlyOccupancy(db, venue.id);
  const promos = db.promos.filter((p) => p.venueId === venue.id);
  const insight = buildAiOperationalSummary(db, venue.id);

  return (
    <MitraLayout user={user} venueName={venue.name}>
      <MitraAiClient
        venue={venue}
        hourlyOccupancy={hourlyOccupancy}
        initialPromos={promos}
        insight={insight}
      />
    </MitraLayout>
  );
}
