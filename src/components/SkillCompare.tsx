import { useState } from "react";
import Link from "next/link";
import type { Entry, Plan } from "@/lib/planner";

export function SkillCompare({entries, active, level, plans, add}: {
  entries: Entry[]; active: Entry; level: number; plans: Plan[]; add: (slug:string)=>void;
}) {
  const [pair, setPair] = useState<Entry[]>([]);
  const next = entries.filter(e => e.level && e.level > level && plans.some(p => p.slug === e.slug))
    .sort((a,b) => a.level! - b.level!)[0];

  function start() {
    const other = entries.find(e => e !== active && plans.some(p => p.slug === e.slug))
      ?? entries.find(e => e !== active && e.group === active.group)
      ?? entries.find(e => e !== active)!;
    setPair([active,other]);
    window.gtag?.("event","gem_compare",{tool:"support_gems"});
  }

  return <section className="rounded-xl border border-zinc-700 bg-zinc-950 p-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="font-bold">Compare skills · Level {level}</h2>
        <p className="text-sm text-zinc-300">{next
          ? "Next level target in your list · " + next.name + " at " + next.level
          : "Check starting requirements and shared supports."}</p></div>
      <button aria-expanded={!!pair.length} onClick={() => pair.length ? setPair([]) : start()}
        className="min-h-11 rounded bg-amber-200 px-4 font-bold text-zinc-950">
        {pair.length ? "Close comparison" : "Compare skills"}</button>
    </div>
    {!!pair.length && <>
      <p className="my-4 text-sm text-zinc-400">Starting values only. Check your actual gem and equipment in game. Shared suggestions appear in cyan.</p>
      <div className="grid grid-cols-2 gap-x-3 gap-y-4 text-sm [overflow-wrap:anywhere] sm:gap-x-6">
        {pair.map((item,i) => <div key={i} className="row-span-6 grid min-w-0 grid-rows-subgrid">
          <select aria-label={i ? "Second skill" : "First skill"} value={item.slug}
            className="min-h-11 w-full min-w-0 rounded border border-zinc-600 bg-zinc-900 px-1"
            onChange={e => {
              const selected = entries.find(o => o.slug === e.target.value)!;
              setPair(pair.map((o,j) => j === i ? selected : o));
            }}>
            {entries.map(o => <option key={o.slug} value={o.slug} disabled={o === pair[1-i]}>{o.name}</option>)}
          </select>
          <div><h3 className="font-bold text-amber-200">{item.name}</h3>{item.use}</div>
          <div><strong>{item.level ? "Level " + item.level + (level >= item.level ? " · Level met" : " · +" + (item.level-level) + " needed") : "Level unverified"}</strong>
            <p>{item.attributes || "Attributes unverified"}</p><p>{item.weapon || "Gear unverified"}</p></div>
          <div><strong>Support ideas</strong>{item.supports.length ? item.supports.map(s =>
            <p key={s} className={pair[1-i].supports.includes(s) ? "text-cyan-200" : "text-zinc-300"}>
              {s}{pair[1-i].supports.includes(s) && " · Shared"}</p>) : <p>No shortlist yet</p>}</div>
          <button disabled={plans.some(p => p.slug === item.slug)} onClick={() => add(item.slug)}
            className="min-h-11 rounded border border-amber-200 text-amber-200 disabled:border-zinc-700 disabled:text-zinc-400">
            {plans.some(p => p.slug === item.slug) ? "Saved" : "Add to checklist"}</button>
          <div className="flex flex-wrap gap-3 underline"><Link href={"/skills/"+item.slug}>Guide</Link>
            {item.source && <a href={item.source}>PoE2DB</a>}</div>
        </div>)}
      </div>
    </>}
  </section>;
}
