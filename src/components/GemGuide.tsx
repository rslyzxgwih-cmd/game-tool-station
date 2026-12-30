import { SkillChecklistLink } from "./SkillChecklistLink";
import { AdPlacement } from "./AdPlacement";
import { RareGuideLink } from "./RareGuideLink";
import { CombatCheck } from "./CombatCheck";
import { GuideDecisions } from "./GuideDecisions";
import Link from "next/link";
import { builds, getSkillBySlug, type Skill } from "@/lib/content";

export function GemGuide({ skill }: { skill: Skill }) {
  const gem = skill.gem!;
  const featured = builds.find(b => b.fieldGuide && b.coreSkills[0].toLowerCase().replaceAll(" ", "-") === gem.compare);
  const direct = builds.filter(b => b.coreSkills.includes(skill.name));
  const links = featured && !direct.includes(featured) ? [...direct, featured] : direct;
  return <main className="bg-[#030304] text-zinc-100">
    <article className="mx-auto max-w-5xl space-y-8 px-5 py-10">
      <Link href="/skills" className="text-sm font-bold text-amber-200">← All skills</Link>
      <header className="border-l-2 border-amber-300 bg-gradient-to-br from-zinc-900 to-cyan-950/30 p-5 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-200">{gem.group} · Tier {gem.tier}</p>
        <h1 className="mt-3 text-3xl font-black sm:text-5xl">{skill.name}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8">{gem.summary}</p>
        <dl className="mt-6 grid gap-4 border-t border-white/15 pt-4 sm:grid-cols-3">
          {[["Minimum level",gem.level],["Starting attributes",gem.attributes],["Weapon",gem.weapon]].map(([label,value])=>
            <div key={label}><dt className="text-sm text-zinc-400">{label}</dt><dd className="mt-1 font-semibold">{value}</dd></div>)}
        </dl>
        <SkillChecklistLink slug={skill.slug} name={skill.name} supports={gem.supports}>
          <RareGuideLink slug={skill.slug} weapon={gem.weapon} tags={skill.tags}/>
        </SkillChecklistLink>
      </header>
      <AdPlacement path={"/skills/"+skill.slug} />
      <div className="grid gap-6 md:grid-cols-2">
        {[["Campaign setup",gem.campaign],["Boss timing",gem.boss]].map(([title,text])=>
          <section key={title}><h2 className="text-xl font-bold">{title}</h2><p className="mt-3 leading-7 text-zinc-300">{text}</p></section>)}
      </div>
      <section className="border border-cyan-300/20 bg-cyan-950/15 p-5">
        {gem.supports.length ? <>
          <h2 className="text-xl font-bold">Support gems to compare</h2>
          <ul className="mt-4 flex flex-wrap gap-3">{gem.supports.map(s=><li key={s} className="bg-cyan-200/10 px-3 py-2 font-bold text-cyan-100">{s}</li>)}</ul>
          <p className="mt-3 text-sm leading-6 text-zinc-300">Test one option at a time. {gem.test} Check socket availability, costs and restrictions in the current game client.</p>
        </> : <>
          <h2 className="text-xl font-bold">{gem.slug === "detonate" ? "Trigger order" : "Capture checks"}</h2>
          <p className="mt-3 leading-7 text-zinc-300">{gem.test}</p>
        </>}
      </section>
      <section><h2 className="text-xl font-bold">Builds and alternatives</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">{links.map(b=><li key={b.slug}>
          <Link className="block h-full border border-zinc-700 p-4 hover:border-amber-200" href={`/builds/${b.slug}`}>
            <span className="block text-xs uppercase tracking-wider text-amber-200">{direct.includes(b) ? "Uses " + skill.name : "Compare playstyles"} · {b.class}</span>
            <span className="mt-2 block font-bold">{b.title} ↗</span>
          </Link></li>)}</ul>
      </section>
        <CombatCheck path={"/skills/" + skill.slug} />
        <GuideDecisions slug={skill.slug} />
      <nav aria-label="Related skills" className="flex flex-wrap gap-5">Related skills
        {gem.related.map(slug=><Link key={slug} className="text-cyan-200 underline" href={`/skills/${slug}`}>{getSkillBySlug(slug)?.name}</Link>)}
      </nav>
      <p className="border-t border-white/10 pt-4 text-sm text-zinc-400">Reviewed 19 December 2026 · <a className="underline" href={gem.source}>Gem data and support options on PoE2DB</a></p>
    </article>
  </main>;
}
