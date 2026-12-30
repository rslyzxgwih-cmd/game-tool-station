import Link from "next/link";
import {RareAdvisor} from "@/components/RareAdvisor";
import {JsonLd} from "@/components/JsonLd";
import {absoluteUrl} from "@/lib/seo";

const path="/tools/rare-gear";
export const metadata={
  title:"POE2 Rare Gear Analyzer",
  description:"Compare POE2 rare listings, check upgrade value, scan English sales screenshots and track your own completed trades by league and currency.",
  alternates:{canonical:path}
};

export default function Page(){
  return <main className="min-h-screen bg-[#08090b] px-4 py-10 text-zinc-100">
    <JsonLd data={{"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[
      {"@type":"ListItem",position:1,name:"Home",item:absoluteUrl("/")},
      {"@type":"ListItem",position:2,name:"Rare Gear Analyzer",item:absoluteUrl(path)}
    ]}}/>
    <div className="mx-auto max-w-5xl">
      <Link href="/" className="text-sm text-amber-200">← POE2 Starter Tools</Link>
      <h1 className="mt-5 text-3xl font-black sm:text-5xl">POE2 Rare Gear Analyzer</h1>
      <p className="mt-4 max-w-3xl leading-7 text-zinc-300">Worth keeping? Hover an identified rare in the English client and press Ctrl+C. Paste below for a keep or price-check suggestion. No price or budget needed. Compare up to five swaps. History is optional and stays on this device.</p>
      <a href="#sales" className="mt-4 inline-block text-cyan-200 underline">Compare listings &amp; track sales ↓</a>
      <a href="#import-sales" className="ml-4 inline-block text-cyan-200 underline">Import sales history ↓</a>
      <Link href="/tools/my-gear" className="ml-4 inline-block text-amber-200 underline">My gear →</Link>
      <div className="mt-3 flex flex-wrap gap-4 text-cyan-200 underline">
        <a href="#stash">Batch analyzer</a><a href="#craft">Crafting costs</a><a href="/tools/market#routes">Currency routes</a>
      </div>
      <RareAdvisor/>
      <h2 className="text-xl font-bold">What the comparison covers</h2>
      <p className="my-3 max-w-3xl leading-7 text-zinc-300">Tracks life, attributes, resistances before caps, movement speed, weapon DPS and selected rolls for skill levels, Spirit, energy shield, attack and cast speed and critical hits. A loss in a tracked roll flags a swap for review. It does not calculate skill damage, conditional effects, defence ratings or your character’s final stats. A rare with no matches can still be valuable. Compare actual listings before selling.</p>
      <div className="flex flex-wrap gap-6 text-cyan-200 underline">
        <Link href="/tools/support-gems">Check character requirements</Link>
        <Link href="/tools/weapon-dps">Compare weapon damage</Link>
        <Link href="/tools/market">Unique prices</Link>
      </div>
    </div>
  </main>
}
