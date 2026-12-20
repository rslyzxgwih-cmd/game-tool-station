import { createContext, useContext, useState } from "react";
import { maxRecords, readRankings, resumeRanking, type RankingRecord, type RankingArchive } from "@/lib/rankingArchive";
import type { Loadout } from "@/lib/loadouts";
import { currencies } from "@/lib/weaponShelf";

const btn="min-h-11 rounded-md border border-white/20 px-3 font-semibold hover:border-cyan-200 disabled:opacity-50";
export const RankingContext=createContext<RankingArchive & {temporary:boolean;restore?:RankingRecord} | null>(null);

export function SaveRanking({capture,onSaved}:{onSaved:()=>void;capture:(title:string)=>RankingRecord}){
  const archive=useContext(RankingContext);
  const [title,setTitle]=useState("");
  const [notice,setNotice]=useState("");
  if(!archive)return null;
  const full=archive.records.length>=maxRecords;
  return <div className="my-3 rounded-lg border border-white/15 p-3">
    <div className="flex flex-wrap items-end gap-2">
      <label className="min-w-0 grow">Plan name
        <input className="mt-1 block min-h-11 w-full rounded border border-white/20 bg-zinc-950 px-2 text-base" maxLength={40}
          value={title} placeholder="Boss upgrade" onChange={e=>{setTitle(e.target.value);setNotice("");}}/>
      </label>
      <button disabled={full||!title.trim()} className={btn+" text-cyan-100"} onClick={()=>{
        try{
          const records=readRankings([capture(title),...archive.records]);
          archive.update(records);onSaved();setTitle("");setNotice("Added "+records[0].title+" to plan history.");
          window.gtag?.("event","gear_plan_save",{tool:"support_gems"});
        }catch{setNotice("Check prices, budgets and DPS in every currency before saving.");}
      }}>Save plan</button>
    </div>
    <p className="mt-2 text-zinc-300">Each save adds a dated copy for this character, including all currencies and filters. {archive.records.length}/{maxRecords} saved.</p>
    {full && <p className="text-amber-200">Remove an older plan to make space.</p>}
    {archive.temporary && <p role="alert">Temporary only. Export this character before leaving.</p>}
    <p role="status" className="break-words text-cyan-100">{notice}</p>
  </div>;
}

export function PlanHistory({archive,list,restore}:{archive:RankingArchive;list:Loadout[];restore:(record:RankingRecord,first:string)=>void}){
  const [removing,setRemoving]=useState<number>();
  const {records,update}=archive;
  if(!records.length)return null;
  return <details id="upgrade-history" className="scroll-mt-40 mt-3 rounded-lg border border-amber-200/30 bg-amber-100/5 px-3 text-sm">
    <summary className="cursor-pointer py-3 font-semibold text-amber-100">Saved upgrade plans · {records.length}</summary>
    <p className="text-zinc-300">Restore replaces temporary comparisons and recalculates checks for your current skills and level. Only unchanged sets receive quotes. Prices are historical.</p>
    <ul className="max-h-96 divide-y divide-white/15 overflow-y-auto">
      {[...records].sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.time-a.time).map(record=>{
        const {skipped,blocked,first}=resumeRanking(record,list);
        const {title,time,base,unit,budgets,pinned,rows}=record;
        return <li key={time} className="space-y-2 py-3">
          <strong className="block break-words">{title}</strong>
          <p className="break-words text-zinc-300">{new Date(time).toLocaleString()} · From {base.name}{record.selected?" → "+record.selected:""} · {rows.length} alternatives · {budgets[unit]??"No limit"} {unit}</p>
          {blocked?<p className="text-amber-200">{blocked}. History remains available.</p>:!!skipped.length && <p className="break-words text-amber-200">Changed or missing, skipped · {skipped.join(", ")}</p>}
          <details>
            <summary className="cursor-pointer py-2 text-cyan-100">View saved quotes</summary>
            <p>Baseline DPS · {record.start||"Unknown"}</p>
            {currencies.map(c=>budgets[c] && <p key={c}>Budget · {budgets[c]} {c}</p>)}
            {rows.map(({item,dps,prices})=><p key={item.name} className="break-words py-1">{item.name} · {dps||"Unknown"} DPS · {currencies.filter(c=>prices[c]).map(c=>prices[c]+" "+c).join(" / ")||"Unpriced"}</p>)}
          </details>
          <div className="flex flex-wrap gap-2">
            <button className={btn+" bg-cyan-100 text-zinc-950"} disabled={!!blocked} onClick={()=>restore(record,first)}>Restore plan</button>
            <button className={btn} aria-pressed={pinned} onClick={()=>update(records.map(r=>r===record?{...r,pinned:!pinned}:r))}>{pinned?"Unpin":"Pin"}</button>
            {removing===time?<><button className={btn} onClick={()=>setRemoving(undefined)}>Keep</button>
              <button className={btn+" text-amber-200"} onClick={()=>{update(records.filter(r=>r!==record));setRemoving(undefined);}}>Confirm removal</button></>:
              <button className={btn} onClick={()=>setRemoving(time)}>Remove plan</button>}
          </div>
        </li>;
      })}
    </ul>
  </details>;
}
