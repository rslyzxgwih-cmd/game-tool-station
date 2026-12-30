import { AdPlacement } from "@/components/AdPlacement";
import Link from "next/link";
import { builds, skills } from "@/lib/content";
import options from "@/lib/supportOptions.json";
import { GemPlanner } from "@/components/GemPlanner";

export const metadata = {
  title: "POE2 Gem Finder & Character Planner",
  description: "Find support gems, choose a Path of Exile 2 build and track skills, levels and goals for multiple characters. Export your checklist to another device.",
  alternates: { canonical: "/tools/support-gems" },
};

export default function SupportGemsPage() {
  const extra = new Map(Object.entries(options));
  const entries = skills.map(({ name, slug, gem, tags, bestFor }) => {
    const info = gem ?? extra.get(slug);
    return {
      name, slug, group: info?.group ?? (tags[0].charAt(0).toUpperCase() + tags[0].slice(1)),
      supports: info?.supports ?? [], source: info?.source,
      test: gem?.test, use: bestFor, level: info?.level, attributes: info?.attributes, weapon: info?.weapon,
    };
  }).sort((a,b) => a.name.localeCompare(b.name));
  const byName = new Map(skills.map(skill => [skill.name, skill.slug]));
  const templates = builds.map(build => ({
    slug: build.slug, title: build.title, hero: build.class,
    core: build.coreSkills.map(name => {
      const slug = byName.get(name);
      if (!slug) throw new Error("Unknown skill: " + name);
      return slug;
    }),
    steps: build.levelingPlan,
  }));
  return <main className="min-h-screen bg-[#050608] px-4 pb-16 pt-8 text-zinc-100">
    <div className="mx-auto max-w-6xl">
      <p className="text-xs font-bold uppercase tracking-[.2em] text-amber-200">Path of Exile 2 · Skill planner</p>
      <h1 className="mt-2 text-3xl font-black sm:text-5xl">Support Gem Finder</h1>
      <Link href="/tools/rare-gear" className="inline-flex min-h-12 items-center rounded-lg border border-amber-300/50 px-5 py-3 font-bold text-amber-200 hover:bg-amber-300/10">Analyze rare gear →</Link>
      <p className="mt-3 max-w-3xl text-zinc-300">Compare skills side by side or work backwards from a support gem. Paste item text to compare attributes and resistances, check skill requirements and save gear loadouts. Review swap risks, plan your level route and copy missing supports.</p>
      <Link className="mt-3 inline-flex min-h-11 items-center font-bold text-cyan-200 underline" href="/tools/weapon-dps">Compare weapon DPS →</Link>
      <Link className="ml-3 text-cyan-200 underline" href="/tools/market">Check unique prices →</Link>
      <GemPlanner entries={entries} templates={templates} />
        <AdPlacement path="/tools/support-gems" />
    </div>
  </main>;
}
