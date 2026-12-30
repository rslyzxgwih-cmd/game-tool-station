"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { hiddenKey, legacyKey, libraryKey } from "@/lib/characterKeys";
import { guideProgress } from "@/lib/planner";

type Props = { slug: string; name: string; supports: readonly string[]; children?:React.ReactNode };

export function SkillChecklistLink({ slug, name, supports, children }: Props) {
  const [saved, setSaved] = useState<ReturnType<typeof guideProgress>>(null);
  useEffect(() => {
    function refresh() {
      try {
        if (!supports.length || localStorage.getItem(hiddenKey) === "1") {
          setSaved(null);
          return;
        }
        const raw = localStorage.getItem(libraryKey);
        setSaved(guideProgress(raw, raw === null ? localStorage.getItem(legacyKey) : null, slug, supports));
      } catch { setSaved(null); }
    }
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [slug, supports]);

  const progress = saved?.slug === slug ? saved : null;
  return <div className="mt-3">
    {supports.length > 0 && <p className="text-sm leading-6 text-zinc-300">
      {progress ? <>
        <strong className="text-amber-200">{progress.count}/{supports.length} found</strong>
        {progress.next ? <> · Next on your list: {progress.next}</> : " · Checklist complete"}
      </> : "Check off gems as you find them. Progress stays in this browser."}
    </p>}
    <div className="mt-2 flex flex-wrap items-center gap-2">
    <Link data-guide-tool="planner" href={"/tools/support-gems#" + slug}
      className="inline-flex min-h-11 max-w-full items-center rounded-md bg-cyan-200 px-3 py-2 text-sm font-bold text-zinc-950 hover:bg-cyan-100 focus-visible:outline focus-visible:outline-amber-200">
      {supports.length ? <>{progress ? (progress.next ? "Resume" : "Review") : "Open"} {name} checklist →</> : "No verified supports yet · Explore Gem Finder →"}
    </Link>
    {children}
    </div>
  </div>;
}
