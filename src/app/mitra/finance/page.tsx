import { redirect } from "next/navigation";
import { requireMitraContext } from "@/lib/mitra-context";
import { MitraLayout } from "@/components/MitraLayout";
import { MitraFinanceClient } from "@/components/MitraFinanceClient";

export const dynamic = "force-dynamic";

export default async function MitraFinancePage() {
  const { user, db, venue } = await requireMitraContext();

  // Defense-in-depth RBAC check
  if (user.role !== "VENUE_OWNER") {
    redirect("/mitra?denied=finance");
  }

  const bookings = db.bookings.filter((b) => b.venueId === venue.id);

  return (
    <MitraLayout user={user} venueName={venue.name}>
      <MitraFinanceClient venue={venue} bookings={bookings} />
    </MitraLayout>
  );
}
