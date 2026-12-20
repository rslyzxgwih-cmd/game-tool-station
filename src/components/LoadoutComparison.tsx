import { LoadoutRanking, type RankedSwap } from "./LoadoutRanking";
import { loadoutKey, resistanceChanges } from "@/lib/loadoutRanking";
import { UpgradeValue } from "./UpgradeValue";
import { NetChanges } from "./NetChanges";
import { useEffect, useRef, useState } from "react";
import { stats } from "@/lib/gear";
import { readLoadouts, compareLoadouts, loadoutChecklist, putLoadout, type Pair, type SaveLoadouts, type Loadout } from "@/lib/loadouts";
import type { Entry } from "@/lib/planner";

const signed=(n:number)=>n>0?"+"+n:String(n);

export function LoadoutComparison({list,entries,level,save,comparison}:{
  comparison?:Pair; save:SaveLoadouts; list:Loadout[]; entries:Entry[]; level:number;
}) {
  const a=list.find(l=>l.name===comparison?.[0])??list[0];
  const b=list.find(l=>l.name===comparison?.[1] && l!==a)??list.find(l=>l!==a)??a;
  const panel=useRef<HTMLDetailsElement>(null);
  const [copy,setCopy]=useState<{text:string;ok:boolean}|null>(null);
  const [pending,setPending]=useState<RankedSwap|null>(null);
  const analysis=useRef<((row:RankedSwap)=>void)|null>(null);
  useEffect(()=>{
    if(pending && pending.name===b.name && analysis.current){
      analysis.current(pending);
      setPending(null);
    }
  },[pending,b.name]);
  const [added,setAdded]=useState("");
  useEffect(()=>{
    if (added && panel.current) {
      panel.current.open=true;
      panel.current.querySelector("summary")?.focus({preventScroll:true});
      panel.current.scrollIntoView({block:"start"});
    }
  },[added]);
  function addPreview(name:string,item:Loadout) {
    const next=putLoadout(list,name,item.totals,undefined,item.resistances);
    save(next,[b.name,name.trim()]);
    setAdded(name.trim());
    setCopy(null);
    window.gtag?.("event","gear_loadout_save",{tool:"support_gems"});
  }
  const simulator=<NetChanges key={JSON.stringify([b.name,b.totals,b.resistances])} base={b}
    saveDraft={draft=>save(readLoadouts(list.map(item=>item===b ? {...item,draft} : item)),a===b?undefined:[a.name,b.name])}
    list={list} addPreview={addPreview} entries={entries} level={level}/>;
  if (a===b) return simulator;
  const {gear,resists}=compareLoadouts(a,b,entries,level);
  const checklist=loadoutChecklist(b,gear,level);
  const excluded=gear.rows.filter(r=>r.state==="unknown" || r.state==="future").length;
  const affected=gear.rows.filter(r=>["lost","gained","short"].includes(r.state));
  return <details ref={panel} id="saved-comparison" onToggle={e=>{
    if (e.currentTarget.open && !comparison) save(list,[a.name,b.name]);
  }} className="scroll-mt-40 rounded-lg border border-cyan-300/25 bg-zinc-950 px-3">
    <summary className="cursor-pointer py-3 font-bold text-cyan-100">Compare two saved loadouts</summary>
    <p className="text-sm text-zinc-300">Preview a switch between saved sets. This character remembers the pair and direction. Unsaved previews are cleared when you leave.</p>
    <div className="my-3 grid gap-2 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
      {[a,b].map((item,i)=><label key={i} className={i?"min-w-0 sm:col-start-3 sm:row-start-1":"min-w-0"}>
        {i?"To":"From"}
        <select value={item.name} className="mt-1 block min-h-11 w-full rounded border border-white/20 bg-zinc-900 px-2"
          onChange={e=>{
            setAdded("");
            const value=e.target.value;
            save(list,i===0 ? [value,value===b.name?a.name:b.name] : [value===a.name?b.name:a.name,value]);
          }}>
          {list.map(l=><option key={l.name} value={l.name}>{l.name}</option>)}
        </select>
      </label>)}
      <button className="min-h-11 rounded border border-white/20 px-3 sm:col-start-2 sm:row-start-1"
        onClick={()=>{setAdded("");save(list,[b.name,a.name]);}}>Swap sides</button>
    </div>
    <LoadoutRanking key={loadoutKey(a)} selected={b.name} base={a} list={list} entries={entries} level={level}
      review={row=>{
        setAdded("");setPending(row);
        if(row.name!==b.name)save(list,[a.name,row.name]);
      }}/>
    <section className="mb-4 rounded-md border border-cyan-200/20 bg-cyan-950/30 p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="min-w-0 break-words font-bold text-cyan-100">{checklist.title}</h4>
        <button className="min-h-11 rounded-md bg-cyan-100 px-3 font-bold text-zinc-950" onClick={async()=>{
          const text=checklist.text;
          try {await navigator.clipboard.writeText(text);setCopy({text,ok:true});}
          catch {setCopy({text,ok:false});}
        }}>Copy checklist</button>
      </div>
      <div className="mt-2 space-y-1" aria-live="polite">
        {checklist.lines.map((line,i)=><p key={i} className={i<2?"text-white":"text-zinc-300"}>{line}</p>)}
      </div>
      {copy?.text===checklist.text && (copy.ok ?
        <p className="mt-2 text-cyan-100" role="status">Checklist copied.</p> :
        <label className="mt-2 block">Copy manually
          <textarea className="block w-full rounded bg-black p-2" rows={6} readOnly
            value={checklist.text} onFocus={e=>e.currentTarget.select()}/>
        </label>)}
    </section>
    {added===b.name && <p role="status" className="mb-3 break-words text-sm text-cyan-200">Added {added} to this character. Comparing it with {a.name}.</p>}
    <UpgradeValue key={JSON.stringify([a.name,b.name,a.totals,b.totals,a.resistances,b.resistances])}
      scope={a.name+" → "+b.name} before={a.totals} after={b.totals} gear={gear}
      analysis={analysis} res={resistanceChanges(b,resists)}/>
    {simulator}
    <div aria-live="polite" className="space-y-3 pb-4 text-sm">
      <div className="grid grid-cols-[1.3fr_1fr_1fr_1fr] gap-y-2 text-right tabular-nums">
        <span className="text-left">Stat</span><span>From</span><span>To</span><span>Change</span>
        {stats.map(k=><div className="contents" key={k}>
          <span className="text-left">{k}</span><span>{a.totals[k]}</span><span>{b.totals[k]}</span>
          <span>{signed(b.totals[k]-a.totals[k])}</span>
        </div>)}
      </div>
      <h4 className="font-bold">Skill requirements · Level {level}</h4>
      {entries.length ? <>
        <p>{gear.lost} newly short · {gear.gained} newly met · {excluded} above level or missing data</p>
        {affected.map(({entry,state,gaps,prior})=><p key={entry.slug} className={state==="gained"?"text-cyan-200":"text-amber-200"}>
          <strong>{entry.name}</strong> · {state==="gained"?"Now met":state==="lost"?"Newly short":"Still short"} · {prior.join(", ")||"Met"} → {gaps.join(", ")||"Met"}
        </p>)}
      </> : <p>Add skills to your plan to check their requirements.</p>}
      <h4 className="font-bold">Effective resistances</h4>
      {resists ? resists.map(r=><div key={r.type} className="border-t border-white/10 pt-2">
        <div className="flex flex-wrap justify-between gap-x-2">
          <strong>{r.type}</strong>
          <span className={r.delta<0?"text-amber-200":"text-zinc-100"}>{r.before}% → {r.after}% ({signed(r.delta)} pts)</span>
        </div>
        <p className="text-zinc-400">Cap {r.oldCap}% → {r.cap}% · {r.margin<0 ? -r.margin+" pts short":r.margin===0?"At cap":r.margin+" pts over cap"}</p>
      </div>) : <p>Both sets need saved resistance totals and caps to compare.</p>}
    </div>
  </details>;
}
