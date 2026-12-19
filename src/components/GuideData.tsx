import Link from "next/link";
import { absoluteUrl, siteConfig } from "@/lib/seo";

import { JsonLd } from "@/components/JsonLd";

export function WebsiteData() {
  return <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: siteConfig.name, url: absoluteUrl("/") }} />;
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
    {children}
    {["rapid-shot", "poe2-mercenary-rapid-shot-build"].includes(slug) && (
      <aside className="mx-auto max-w-4xl border-t border-cyan-300/20 px-5 py-6 text-sm text-zinc-300">
        Shots firing late? Compare latency and frame time before changing your gear.{" "}
        <Link className="text-cyan-200 underline" href="/tools/exitlag" data-placement={group}>
          Check for network lag
        </Link>
      </aside>
    )}
  </>;
}
