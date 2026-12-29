import Link from "next/link";
import { getSkillBySlug } from "@/lib/content";
import { guideDecisions } from "@/lib/guideDecisions";

export function GuideDecisions({ slug }: { slug: string }) {
  const choices = guideDecisions.filter(item => item.from.includes(slug));
  if (!choices.length) return null;
  return (
    <section className="mt-6 border-t border-cyan-300/20 pt-5">
      <h2 className="text-xl font-bold text-white">What to try next</h2>
      <p className="mt-1 text-sm text-zinc-400">Compare playstyles. Check weapon and level requirements before switching.</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {choices.map(({ to, label, reason }) => (
          <li key={to}>
            <Link href={to} prefetch={false} className="block h-full rounded-lg border border-cyan-300/20 bg-cyan-950/20 p-4 hover:border-cyan-200 focus-visible:outline focus-visible:outline-amber-200">
              <strong className="text-cyan-200">{label ?? getSkillBySlug(to.slice("/skills/".length))?.name} →</strong>
              <span className="mt-2 block text-sm leading-6 text-zinc-300">{reason}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
