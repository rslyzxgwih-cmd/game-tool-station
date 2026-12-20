import { skills } from "@/lib/content";
import options from "@/lib/supportOptions.json";
import { GemPlanner } from "@/components/GemPlanner";

export const metadata = {
  title: "POE2 Support Gem Finder & Checklist",
  description: "Search by skill or support gem, compare suggested pairings and save a checklist on this device for your next Path of Exile 2 session.",
  alternates: { canonical: "/tools/support-gems" },
};

export default function SupportGemsPage() {
  const extra = new Map(Object.entries(options));
  const entries = skills.map(({ name, slug, gem, tags }) => {
    const info = gem ?? extra.get(slug);
    return {
      name, slug, group: info?.group ?? (tags[0].charAt(0).toUpperCase() + tags[0].slice(1)),
      supports: info?.supports ?? [], source: info?.source,
      test: gem?.test,
    };
  }).sort((a,b) => a.name.localeCompare(b.name));
  return <main className="min-h-screen bg-[#050608] px-4 pb-16 pt-8 text-zinc-100">
    <div className="mx-auto max-w-6xl">
      <p className="text-xs font-bold uppercase tracking-[.2em] text-amber-200">Path of Exile 2 · Skill planner</p>
      <h1 className="mt-2 text-3xl font-black sm:text-5xl">Support Gem Finder</h1>
      <p className="mt-3 max-w-3xl text-zinc-300">Find a skill or work backwards from a support gem. Save a shortlist and check off the gems you find in game.</p>
      <GemPlanner entries={entries} />
    </div>
  </main>;
}
