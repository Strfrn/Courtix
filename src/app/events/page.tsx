import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { PlayerLayout } from "@/components/PlayerLayout";
import { EventsClient } from "@/components/EventsClient";

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const user = await getSessionUser();
  const db = getDb();

  return (
    <PlayerLayout user={user}>
      <EventsClient initialEvents={db.events} user={user} />
    </PlayerLayout>
  );
}
