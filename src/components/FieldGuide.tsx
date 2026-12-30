import { AdPlacement, MarketLink } from "@/components/AdPlacement";
import { CombatCheck } from "./CombatCheck";
import Link from "next/link";
import { getBuildBySlug, getSkillBySlug, type Build } from "@/lib/content";
import type { Route } from "@/lib/fieldGuides";

export function FieldGuide({ build, route }: { build: Build; route: Route }) {
  const other = getBuildBySlug(route.alternative);
  return <main className="bg-[#030304] text-zinc-100">
    <article className="mx-auto max-w-4xl space-y-8 px-5 py-10">
      <Link href="/builds" className="text-amber-200">← All builds</Link>
      <header className="border-l-2 border-amber-300 bg-zinc-900 p-6">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-200">{route.style} · {route.hero}</p>
        <h1 className="mt-3 text-3xl font-black sm:text-5xl">{build.title}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-zinc-200">{route.summary}</p>
      </header>
      <section><h2 className="text-xl font-bold">How {route.skills[0]} works</h2>
        <p className="mt-3 leading-7 text-zinc-300">{route.mechanic}</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">{route.skills.map((name,i) => {
          const skill = getSkillBySlug(name.toLowerCase().replace(/[^a-z0-9]+/g, "-"))!;
          return <Link key={name} href={`/skills/${skill.slug}`} className="border border-cyan-300/20 bg-cyan-950/20 p-4 font-bold text-cyan-100 hover:border-cyan-300">
            <span className="mb-1 block text-xs font-normal text-zinc-400">{i ? "Companion skill" : "Main skill"}</span>{name} ↗</Link>;
        })}</div>
      </section>
      {["Campaign setup", "Clearing packs", "Boss rotation"].map((heading,i) =>
        <section key={heading}><h2 className="text-xl font-bold"><span className="mr-3 text-amber-200">0{i+1}</span>{heading}</h2>
          <p className="mt-2 leading-7 text-zinc-300">{build.levelingPlan[i]}</p></section>)}
        <MarketLink path={"/builds/"+build.slug} />
        <AdPlacement path={"/builds/"+build.slug} />
      <section><h2 className="text-xl font-bold">Upgrade priorities</h2>
        <ol className="mt-3 list-decimal space-y-3 pl-6 leading-7 text-zinc-300 marker:text-amber-200">{route.upgrades.map(x=><li key={x}>{x}</li>)}</ol></section>
      <aside className="border border-amber-200/30 bg-amber-200/5 p-5"><h2 className="font-bold text-amber-200">Before you respec</h2><p className="mt-2 leading-7">{route.mistake}</p></aside>
      <CombatCheck path={"/builds/" + build.slug} />
        {other && <Link className="block text-cyan-200 underline" href={`/builds/${other.slug}`}>Compare with {other.title}</Link>}
      <p className="border-t border-white/10 pt-5 text-sm leading-6 text-zinc-400">Mechanics reviewed 19 December 2026 · <a className="underline" href={"https://poe2db.tw/us/"+route.skills[0].replaceAll(" ","_")}>Gem reference on PoE2DB</a>. These rotations are suggestions. Check your in-game tooltip after patches.</p>
    <AdPlacement path={"/builds/"+build.slug} footer />
    </article>
  </main>;
}
