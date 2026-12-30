import type { ReactNode } from "react";
import { AdFreeGate } from "./AdFreeGate";

export function AdSurface({children}:{children:ReactNode}){
  const sandbox=process.env.GEAR_ACCOUNT_ORIGIN==="http://localhost:3000"&&!process.env.VERCEL&&
    process.env.PAYPAL_SANDBOX_CLIENT_ID&&process.env.PAYPAL_SANDBOX_SECRET;
  return sandbox?<AdFreeGate>{children}</AdFreeGate>:children;
}
