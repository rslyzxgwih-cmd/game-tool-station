import { adsResponse } from "@/lib/adsense";

export const dynamic="force-static";

export function GET(){
  return adsResponse(process.env.ADSENSE_PUBLISHER_ID);
}
