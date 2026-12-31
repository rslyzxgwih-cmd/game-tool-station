import { GuideBanner } from "./GuideBanner";
import Link from "next/link";
import { AdSurface } from "./AdSurface";

// 仅含平台公开的网页嵌入编号，单个页面按可用空间选择一次。
const units={
  "728x90":"ad8ba0988c94b0dbe7b87e3f1feec3a3",
  "160x600":"31e421cb789ac67a38b95d55e0d039f9",
  "320x50":"1300423efd565584c0c44749833d282d",
};

// 12 月 21–27 日按展示排序，旧技能重定向合并到现有 URL。每页只使用一次网络广告代码。
const pages = new Set([
  "/",
  "/skills",
  "/skills/skeletal-warrior",
  "/skills/rain-of-arrows",
  "/skills/bonestorm",
  "/skills/ice-nova",
  "/skills/rapid-shot",
  "/skills/rolling-magma",
  "/skills/perfect-strike",
  "/builds/poe2-mercenary-rapid-shot-build",
  "/skills/toxic-growth",
  "/skills/raise-zombie",
  "/builds/poe2-monk-lightning-staff-build",
  "/skills/stormcaller-arrow",
  "/skills/spearfield",
  "/skills/flame-wall",
  "/builds/monk-crossbow-build",
  "/skills/spark",
  "/skills/galvanic-rounds",
  "/skills/armour-piercing-rounds",
  "/skills/resonating-shield",
  // 12 月 30 日依据近期搜索增量补充。
  "/builds/poe2-warrior-shield-wall-build",
  "/builds/poe2-monk-flicker-strike-build",
  "/skills/shield-wall",
  "/skills/flicker-strike",
  "/tools/weapon-dps",
  "/tools/support-gems",
]);

export function AdPlacement({ path, footer = false }: { path: string; footer?: boolean }) {
  const mode = process.env.ADSTERRA_BANNER_MODE;
  const live = mode === "live" && process.env.VERCEL_ENV === "production";
  if (!pages.has(path) || (!live && mode !== "preview")) return null;
  if (footer) return <AdSurface><aside data-house-ad="build-footer" className="my-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-zinc-950 p-5">
    <p className="text-sm text-zinc-300">Advertising space · Reach POE2 players planning their next build.</p>
    <a href="/contact#partnerships" className="inline-flex min-h-11 items-center font-semibold text-cyan-200 underline">Advertise here →</a>
  </aside></AdSurface>;
  return <AdSurface><GuideBanner key={path} path={path} live={live} units={units} affiliate={(process.env.EXITLAG_PROMOTION ?? "route") === "route"} /></AdSurface>;
}

export function MarketLink({path}:{path:string}){
  if(!["/builds/poe2-warrior-shield-wall-build","/builds/poe2-monk-flicker-strike-build","/builds/poe2-mercenary-rapid-shot-build","/builds/poe2-monk-lightning-staff-build"].includes(path))return null;
  return <aside className="my-5 rounded-lg border border-cyan-200/25 bg-cyan-950/20 p-5">
    <h2 className="text-lg font-bold text-cyan-100">Before you buy an upgrade</h2>
    <p className="mt-2 text-sm leading-6 text-zinc-300">Check the unique item’s price history in your league, then compare the seller’s offer. Save a target to review on your next visit.</p>
    <Link href="/tools/market" data-feature-slot="build_middle" prefetch={false} className="mt-2 inline-flex min-h-11 items-center font-bold text-cyan-200 underline">Compare prices and set a target →</Link>
  </aside>;
}
