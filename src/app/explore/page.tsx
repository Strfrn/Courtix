import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { PlayerLayout } from "@/components/PlayerLayout";
import { ExploreClient } from "@/components/ExploreClient";

export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const user = await getSessionUser();
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);

  return (
    <PlayerLayout user={user}>
      <ExploreClient venues={db.venues} defaultDate={today} />
    </PlayerLayout>
  );
}
