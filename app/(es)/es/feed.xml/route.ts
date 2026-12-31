export const dynamic = "force-static";

import { feedResponse } from "@/lib/feed-response";

export function GET() {
  return feedResponse("es");
}
