import Link from "next/link";
import { absoluteUrl, siteConfig } from "@/lib/seo";

import { GuideAdPreview } from "./GuideAdPreview";
import { JsonLd } from "@/components/JsonLd";

export function WebsiteData() {
  return <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: siteConfig.name, url: absoluteUrl("/") }} />;
}

const latencyChecks: Record<string, string> = {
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
        {latencyChecks[slug]}{" "}
        <Link className="text-cyan-200 underline" href="/tools/exitlag" data-placement={group}>
          Check for network lag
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
        <Link className="mx-auto flex min-h-10 max-w-6xl items-center justify-center text-center font-bold hover:underline"
          data-guide-tool="planner" href={`/tools/support-gems#build=${slug}`}>Plan this build · Track skills and leveling goals →</Link>
      </aside>
    )}
    {children}
    {!hasEarlyTools(group, slug) && <GuideTools group={group} slug={slug} />}
    <GuideAdPreview />
  </>;
}
