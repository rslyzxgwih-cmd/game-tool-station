import Link from "next/link";
import { Market } from "@/components/Market";
import { JsonLd } from "@/components/JsonLd";
import { absoluteUrl } from "@/lib/seo";

const path="/tools/market";
export const metadata={
  title:"POE2 Unique Item Price Checker",
  description:"Check Path of Exile 2 unique prices, convert Divine, Chaos and Exalted Orbs, set gear budgets and see watchlist price targets by league.",
  alternates:{canonical:path}
};

export default function MarketPage(){
  return <main className="min-h-screen bg-[#08090b] px-4 py-10 text-zinc-100">
    <JsonLd data={{"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[
      {"@type":"ListItem",position:1,name:"Home",item:absoluteUrl("/")},
      {"@type":"ListItem",position:2,name:"Unique Item Price Checker",item:absoluteUrl(path)}
    ]}}/>
    <div className="mx-auto max-w-5xl">
      <Link href="/" className="text-sm text-amber-200">← POE2 Starter Tools</Link>
      <h1 className="mt-4 text-3xl font-black sm:text-5xl">POE2 Unique Item Price Checker</h1>
      <Link href="/tools/rare-gear" className="inline-flex min-h-12 items-center rounded-lg border border-amber-300/50 px-5 py-3 font-bold text-amber-200 hover:bg-amber-300/10">Analyze rare gear →</Link>
      <p className="mt-4 max-w-3xl leading-7 text-zinc-300">Pick a league and item group, then search for a unique. Enter an offer to compare it with each item’s latest dated price from <a className="underline" href="https://poe2scout.com/">POE2 Scout</a>. Check the date before trading.</p>
      <Link className="inline-block py-3 font-bold text-cyan-200 underline" href="/tools/my-gear#portfolio">Price alerts &amp; portfolio →</Link>
      <p className="text-sm text-zinc-400">Watch an item for a buy target. Record it as owned to set a sell target. Check both in My gear.</p>
      <Market/>
      <div className="grid gap-6 border-t border-zinc-700 pt-6 text-sm leading-6 text-zinc-300 md:grid-cols-2">
        <section><h2 className="text-lg font-bold text-white">Reading a price gap</h2>
          <p>An offer of 80 ex against a 100 ex reference is 20% below that observation. Compare rolls, sockets and corruption before deciding. A reference price cannot confirm a sale or guarantee an available listing.</p>
          <Link href="/tools/weapon-dps" className="inline-block py-3 text-cyan-200 underline">Check weapon damage before buying →</Link>
        </section>
        <section><h2 className="text-lg font-bold text-white">History and watchlist</h2>
          <p>We request seven daily observations and skip missing prices. Change runs from the earliest available point to the latest. Results can be cached and may lag the market. Watch saves item IDs in this browser for the selected league and group. Set a target in ex after saving an item. Choose My watchlist to review targets across all five groups in the selected league. Copy a shopping list for each group with recent prices at or below your targets. Select Record as owned on a watched item to track quantity, cost and estimated value in My gear. Open History for a chart or Daily movers for ranked price changes. Prices older than 48 hours cannot trigger a match. Removing a watch clears its target. No emails or push notifications are sent.</p>
          <p>Search text and offers stay in this tab. <Link className="underline" href="/privacy">Privacy details</Link></p>
        </section>
      </div>
    </div>
  </main>
}
