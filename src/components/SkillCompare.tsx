import { pairChecklist } from "@/lib/roadmap";
import { useState } from "react";
import Link from "next/link";
import type { Entry, Plan } from "@/lib/planner";

export function SkillCompare({entries, active, level, plans, add, check, saved, remember, temporary}: {
  saved?: [string,string]; remember:(value?:[string,string])=>void; temporary:boolean;
  check: (item:Entry, support:string, checked:boolean)=>void;
  entries: Entry[]; active: Entry; level: number; plans: Plan[]; add: (slug:string)=>void;
}) {
  const [pair, setPair] = useState<Entry[]>([]);
  const next = entries.filter(e => e.level && e.level > level && plans.some(p => p.slug === e.slug))
    .sort((a,b) => a.level! - b.level!)[0];

  const summary = pairChecklist(pair, plans, level);
  const pinned = saved?.map(slug=>entries.find(e=>e.slug===slug)).filter((e):e is Entry=>!!e);
  const current = pair.length===2 && pair.every((e,i)=>e.slug===saved?.[i]);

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
    {(!!pair.length || pinned?.length===2) && <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
      {pinned?.length===2 && <>
        <button type="button" disabled={current} className="min-h-11 text-left text-cyan-200 underline disabled:no-underline"
          onClick={()=>{setPair(pinned);window.gtag?.("event","gem_compare_restore",{tool:"support_gems"});}}>
          {current ? "Pinned" : "Resume"} · {pinned[0].name} vs {pinned[1].name}
        </button>
        <button type="button" className="min-h-11 underline" onClick={()=>remember(undefined)}>Unpin</button>
      </>}
      {pair.length===2 && !current && <button type="button" className="min-h-11 rounded border border-cyan-200 px-3 text-cyan-200"
        onClick={()=>remember([pair[0].slug,pair[1].slug])}>{saved ? "Replace pinned pair" : "Pin pair for this character"}</button>}
      {temporary && <span>Session only</span>}
    </div>}
    {!!pair.length && <>
      <details className="my-3 rounded border border-cyan-300/25 bg-cyan-950/20 px-3 text-sm">
        <summary className="cursor-pointer py-3 font-bold text-cyan-200">
          Unchecked support names for this pair · {summary.unverified.length === pair.length ? "Unverified" : summary.missing.length}
        </summary>
        <p>Includes both skills at any level. Unsaved skills start unchecked. Each line lists only the skills still missing that check.</p>
        {summary.unverified.map(name => <p key={name} className="text-amber-200">{name} · No verified support list</p>)}
        {summary.list ? <textarea readOnly aria-label="Unchecked supports for compared skills" value={summary.list}
          onFocus={e=>e.currentTarget.select()} rows={Math.min(7,summary.missing.length+1)}
          className="my-3 w-full rounded bg-zinc-950 p-2 text-base text-zinc-100" /> :
          summary.groups.length > 0 && <p className="py-2 text-emerald-200">All listed supports checked.</p>}
      </details>
      <p className="my-4 text-sm text-zinc-400">Starting values only. Check your actual gem and equipment in game. Save a skill to track its supports here. Check shared supports separately for each skill.</p>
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
          <SupportProgress item={item} other={pair[1-i]} plan={plans.find(p=>p.slug===item.slug)} check={check} />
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

function SupportProgress({item,other,plan,check}: {
  item: Entry; other: Entry; plan?: Plan;
  check: (item:Entry, support:string, checked:boolean)=>void;
}) {
  if (!item.supports.length) return <div><strong>Support ideas</strong><p>No shortlist yet</p></div>;
  return <fieldset className="min-w-0">
    <legend className="font-bold">Support ideas</legend>
    {plan && <p aria-live="polite" className="text-amber-200">{plan.found.length} of {item.supports.length} found</p>}
    {item.supports.map(s => {
      const shared=other.supports.includes(s);
      const text=<span className={shared ? "text-cyan-200" : "text-zinc-300"}>{s}{shared && " · Shared"}</span>;
      return plan ? <label key={s} className="flex min-h-11 cursor-pointer items-center gap-2 border-b border-white/10 py-2">
        <input type="checkbox" className="size-5 shrink-0 accent-amber-200" aria-label={item.name+" · "+s}
          checked={plan.found.includes(s)} onChange={e=>check(item,s,e.target.checked)} />
        {text}
      </label> : <p className="py-2" key={s}>{text}</p>;
    })}
  </fieldset>;
}
