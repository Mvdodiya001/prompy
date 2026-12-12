import { listHubs } from "@/lib/server/discovery";
import { privateJson, withAuth } from "@/lib/server/api";

/** GET /api/hubs: active hubs in display order with their prompt counts. */
export const GET = withAuth(async () => privateJson({ hubs: await listHubs() }));
