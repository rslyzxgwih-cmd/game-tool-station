import { AdPlacement } from "@/components/AdPlacement";
import Link from "next/link";
import { WeaponDps } from "@/components/WeaponDps";
import { JsonLd } from "@/components/JsonLd";
import { absoluteUrl } from "@/lib/seo";

const path="/tools/weapon-dps";
export const metadata={
  title:"POE2 Weapon DPS Calculator",
  description:"Calculate physical, elemental, chaos and total weapon DPS in Path of Exile 2. Compare two weapons, rank favorites by damage and find upgrades within your budget.",
  alternates:{canonical:path}
};

export default function WeaponPage() {
  return <main className="min-h-screen bg-[#08090b] px-4 py-10 text-zinc-100">
    <JsonLd data={{"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[
      {"@type":"ListItem",position:1,name:"Home",item:absoluteUrl("/")},
      {"@type":"ListItem",position:2,name:"Weapon DPS Calculator",item:absoluteUrl(path)}
    ]}}/>
    <div className="mx-auto max-w-5xl">
      <p className="text-xs font-bold uppercase tracking-[.2em] text-amber-200">Path of Exile 2 · Gear tools</p>
      <h1 className="mt-3 text-3xl font-black sm:text-5xl">POE2 Weapon DPS Calculator</h1>
      <Link href="/tools/rare-gear" className="inline-flex min-h-12 items-center rounded-lg border border-amber-300/50 px-5 py-3 font-bold text-amber-200 hover:bg-amber-300/10">Analyze rare gear →</Link>
      <p className="mt-4 max-w-3xl leading-7 text-zinc-300">Hover over a weapon in game, press Ctrl+C and paste its tooltip below. Check the imported values against your item. You can also type the final weapon stats directly.</p>
      <p className="mt-2 text-sm leading-6 text-zinc-400">Use ranges like 80-120. Separate elemental ranges with commas. Leave missing types blank. Raw tooltip text stays in this tab. Save a favorite to rank upgrades against Weapon A by damage or cost per extra DPS.</p>
      <Link className="inline-block py-3 text-cyan-200 underline" href="/tools/market">Check unique weapon prices →</Link>
      <WeaponDps/>
        <AdPlacement path="/tools/weapon-dps" />
      <div className="mt-8 grid gap-6 border-t border-white/15 pt-6 text-sm leading-6 text-zinc-300 md:grid-cols-2">
        <section><h2 className="mb-2 text-lg font-bold text-white">How weapon DPS works</h2>
          <p>Add the minimum and maximum damage on each line, divide by two, then multiply by attacks per second. Sum the results across damage types.</p>
          <p className="mt-2">A weapon with 80–120 physical damage and 1.50 attacks per second deals 150 physical DPS. Use the displayed values once. Local modifiers are already included.</p>
        </section>
        <section><h2 className="mb-2 text-lg font-bold text-white">Will the upgrade help my build?</h2>
          <p>Check the damage type your attacks scale. The estimate excludes skill multipliers, critical hits, accuracy, reload time, enemy defenses, spells and damage over time.</p>
          <p className="mt-2"><Link href="/tools/support-gems" className="font-bold text-cyan-200 underline">Check skill requirements and resistances →</Link></p>
        </section>
      </div>
    </div>
  </main>;
}
