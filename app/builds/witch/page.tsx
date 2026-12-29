import type { Metadata } from "next";
import Link from "next/link";
import { getBuildBySlug, getSkillBySlug } from "@/lib/content";

const buildSlugs = [
  "poe2-beginner-minion-witch-build",
  "poe2-witch-bonestorm-build",
  "poe2-witch-fire-minion-build",
  "poe2-witch-corpse-starter-build",
];
const skillSlugs = ["raise-spectre", "skeletal-warrior", "detonate-dead", "flame-wall"];

export const metadata: Metadata = {
  title: "POE2 Witch Builds",
  description: "Choose a POE2 Witch leveling route with Skeletal Warrior or Bonestorm. Compare minion upkeep, boss timing and the first gear checks.",
  alternates: {
    canonical: "/builds/witch",
  },
};

export default function WitchBuildsPage() {
  const relatedBuilds = buildSlugs.map((slug) => getBuildBySlug(slug)).filter(Boolean);
  const coreSkills = skillSlugs.map((slug) => getSkillBySlug(slug)).filter(Boolean);

  return (
    <main className="bg-[#030304] text-zinc-100">
      <article className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
      <Link href="/builds" className="inline-flex text-sm font-bold text-amber-200 hover:text-amber-100">
        Browse all POE2 builds
      </Link>
      <h1 className="mt-3 text-3xl font-black leading-tight text-white md:text-5xl">POE2 Witch Builds</h1>

      <section className="mt-6 border border-amber-300/20 bg-amber-300/10 p-5">
        <h2 className="text-lg font-black text-white">Quick Answer</h2>
        <p className="mt-2 text-sm leading-6 text-amber-50">
          Choose a Witch starter by how you want to fight. Try both routes against a pack and a boss before investing in gear.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Link href="/skills/skeletal-warrior" className="border border-amber-200/20 bg-black/30 p-4 hover:border-amber-200">
            <strong className="text-amber-200">Skeletal Warrior · Hold the front line →</strong>
            <p className="mt-2 text-sm leading-6">Start here if you prefer moving while minions engage. Check the skill on your sceptre and your spare Spirit before buying another weapon.</p>
          </Link>
          <Link href="/skills/bonestorm" className="border border-cyan-200/20 bg-black/30 p-4 hover:border-cyan-200">
            <strong className="text-cyan-200">Bonestorm · Aim your own volleys →</strong>
            <p className="mt-2 text-sm leading-6">Choose this if you enjoy timing a channel between attacks. Try a boss with no adds to see how often you can stop to cast.</p>
          </Link>
        </div>
        <p className="mt-4 text-sm">
          <Link className="text-cyan-200 underline" href="/tools/support-gems#bonestorm">Plan Bonestorm supports</Link> · <Link className="text-cyan-200 underline" href="/tools/support-gems#skeletal-warrior">Plan Skeletal Warrior supports</Link>
        </p>
      </section>

      <section className="mt-4 border border-cyan-400/15 bg-zinc-950/80 p-5">
        <h2 className="text-lg font-black text-white">Core Skills</h2>
        <ul className="mt-3 grid gap-2 text-sm font-bold text-zinc-300">
          {coreSkills.map((skill) =>
            skill ? (
              <li key={skill.slug} className="border border-cyan-300/15 bg-black/25 px-3 py-2">
                <Link href={`/skills/${skill.slug}`} className="text-cyan-200 hover:text-cyan-100">
                  {skill.name}
                </Link>
              </li>
            ) : null,
          )}
        </ul>
      </section>

      <section className="mt-4 border border-cyan-400/15 bg-zinc-950/80 p-5">
        <h2 className="text-lg font-black text-white">Leveling Path</h2>
        <ol className="mt-3 grid gap-2 text-sm leading-6 text-zinc-300">
          <li className="border border-cyan-300/15 bg-black/25 px-3 py-2">Start with minions for safer early progress.</li>
          <li className="border border-cyan-300/15 bg-black/25 px-3 py-2">Add a corpse or fire skill when pack damage feels slow.</li>
          <li className="border border-cyan-300/15 bg-black/25 px-3 py-2">Upgrade defenses before chasing extra damage layers.</li>
          <li className="border border-cyan-300/15 bg-black/25 px-3 py-2">Move into Detonate Dead or Witchfire routes after the core loop works.</li>
        </ol>
      </section>

      <section className="mt-4 border border-cyan-400/15 bg-zinc-950/80 p-5">
        <h2 className="text-lg font-black text-white">Why This Build</h2>
        <ul className="mt-3 grid gap-2 text-sm leading-6 text-zinc-300">
          <li className="border border-cyan-300/15 bg-black/25 px-3 py-2">Safe beginner positioning.</li>
          <li className="border border-cyan-300/15 bg-black/25 px-3 py-2">Strong corpse and minion scaling.</li>
          <li className="border border-cyan-300/15 bg-black/25 px-3 py-2">Clear routes into leveling and endgame setups.</li>
        </ul>
      </section>

      <section className="mt-4 border border-cyan-400/15 bg-zinc-950/80 p-5">
        <h2 className="text-lg font-black text-white">Related Builds</h2>
        <div className="mt-3 grid gap-2 text-sm font-bold">
          {relatedBuilds.map((item) =>
            item ? (
              <Link
                key={item.slug}
                href={`/builds/${item.slug}`}
                className="border border-cyan-300/15 bg-black/25 px-3 py-2 text-zinc-300 hover:text-cyan-100"
              >
                {item.title}
              </Link>
            ) : null,
          )}
        </div>
      </section>
      </article>
    </main>
  );
}
