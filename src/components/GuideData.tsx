import { RareGuideLink } from "./RareGuideLink";
import Link from "next/link";
import { absoluteUrl, siteConfig } from "@/lib/seo";

import { GuideAdPreview } from "./GuideAdPreview";
import { JsonLd } from "@/components/JsonLd";

export function WebsiteData() {
  return <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: siteConfig.name, url: absoluteUrl("/") }} />;
}

const timingChecks: Record<string,string> = {
  "spark": "If Spark makes crowded fights feel choppy, compare frame time in an empty room and in a pack. Check whether ping rises at the same time.",
  "ice-strike": "If Ice Strike feels slow, try moving between attacks. Check ping and frame time if movement also stalls.",
  "lightning-arrow": "If Lightning Arrow stutters in large packs, compare a single shot with a full volley. Watch for frame-time spikes as well as ping changes.",
  "ice-nova": "If the nova lands away from you, check the nearby Frostbolt first. If dodges also feel late, compare ping and frame time.",
  "perfect-strike": "Practice releasing at the timing cue. If movement also lags between strikes, check ping and frame time.",
  "toxic-growth": "The pustules have their own timer. If movement also stutters before they burst, compare ping and frame time.",
  "stormcaller-arrow": "The lightning bolt follows the arrow after a delay. If ordinary shots and dodges also feel late, check ping and frame time.",
};

export function hasTimingCheck(slug:string){
  return Object.hasOwn(timingChecks,slug);
}

const latencyChecks: Record<string, string> = {
  ...timingChecks,
  "poe2-sorceress-spark-starter-build": "When a room fills with projectiles, check whether frame time or ping changes before trying a different gateway.",
  "poe2-monk-ice-strike-build": "If movement stalls between Ice Strike combos, compare ping and frame time during a quiet stretch and a busy fight.",
  "poe2-ranger-lightning-arrow-starter-build": "If dodges feel late after a volley, compare your ping and frame time against a single target and a pack.",
  "poe2-sorceress-ice-nova-build": "If the screen stutters as you cast into a pack, compare a quiet cast and a crowded fight. Check ping and frame time before changing gear.",
  "poe2-warrior-perfect-strike-build": "If the release cue feels inconsistent, try a few swings in a quiet area. Check ping and frame time if dodges also feel late.",
  "poe2-ranger-toxic-growth-build": "Watch your movement between bursts. If you snap back while moving, compare ping and frame time during the same fight.",
  "poe2-ranger-stormcaller-arrow-build": "Compare a direct shot with the delayed bolt. If both shots and movement feel sluggish, check ping and frame time.",
  "rapid-shot": "If movement also feels delayed with a full clip, compare ping and frame time.",
  "poe2-mercenary-rapid-shot-build": "Shots firing late? Compare latency and frame time before changing your gear.",
  bonestorm: "A longer channel takes time. If movement also feels delayed after release, compare ping and frame time.",
  "poe2-witch-bonestorm-build": "If dodges feel late even between volleys, check ping and frame time during the fight.",
  "rain-of-arrows": "Arrows take time to land. If movement also feels delayed, check ping and frame time before changing your aim.",
  "poe2-ranger-rain-of-arrows-build": "If movement stutters in dense packs, compare frame time and latency before changing your bow setup.",
};

export function hasEarlyTools(group: string, slug: string) {
  return group === "skills" && (slug === "rapid-shot" || slug === "rain-of-arrows");
}

export function GuideTools({ group, slug }: { group: "skills" | "builds"; slug: string }) {
  return <>
    {["rapid-shot","poe2-mercenary-rapid-shot-build","rain-of-arrows","poe2-ranger-rain-of-arrows-build"].includes(slug) &&
      <aside className="bg-zinc-950 px-4 py-4 text-center text-sm font-bold text-cyan-200">
        <p className="mx-auto max-w-xl text-sm font-normal leading-5 text-zinc-300">
          {slug.includes("rapid-shot")?"Choosing a crossbow for Rapid Shot?":"Choosing a bow for Rain of Arrows?"} Put your current weapon in A and the upgrade in B to see the change in weapon DPS.
        </p>
        <Link className="mt-2 inline-flex min-h-11 items-center rounded-md border border-cyan-200/40 bg-cyan-200/10 px-4 hover:bg-cyan-200/20" data-guide-tool="weapon" href="/tools/weapon-dps">Compare {slug.includes("rapid-shot") ? "crossbows" : "bows"} in the weapon DPS calculator →</Link>
      </aside>}
    {latencyChecks[slug] && (
      <aside className="mx-auto max-w-4xl border-t border-cyan-300/20 px-5 py-4 text-sm text-zinc-300">
        <p className="leading-6">{latencyChecks[slug]}</p>
        <Link className="inline-flex min-h-11 items-center font-bold text-cyan-200 underline underline-offset-4" href="/tools/exitlag" data-placement={group}>
          Check ping and frame time →
        </Link>
      </aside>
    )}
  </>;
}

export function GuideData({ group, slug, title, children }: {
  group: "skills" | "builds"; slug: string; title: string; children: React.ReactNode;
}) {
  const url = absoluteUrl("/" + group + "/" + slug);
  return <>
    <JsonLd data={{ "@context": "https://schema.org", "@graph": [
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: group === "skills" ? "Skills" : "Builds", item: absoluteUrl("/" + group) },
        { "@type": "ListItem", position: 3, name: title, item: url },
      ] },
      { "@type": "Article", headline: title, mainEntityOfPage: url, inLanguage: "en" },
    ] }} />
    {group === "builds" && (
      <aside className="border-b border-amber-200/15 bg-zinc-950 px-4 py-2 text-sm text-amber-200">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-1">
        <Link className="flex min-h-10 items-center justify-center text-center font-bold hover:underline"
          data-guide-tool="planner" href={`/tools/support-gems#build=${slug}`}>Plan this build · Track skills and leveling goals →</Link>
        <RareGuideLink slug={slug}/>
        </div>
      </aside>
    )}
    {children}
    {!hasEarlyTools(group, slug) && !(group==="skills" && hasTimingCheck(slug)) && <GuideTools group={group} slug={slug} />}
    <GuideAdPreview />
  </>;
}
