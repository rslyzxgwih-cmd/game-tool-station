import { useState } from "react";
import { priceGap, readWatches, watchKey, watchLimit, watchResults, type WatchPair, type PriceWatch } from "@/lib/priceWatch";
import { priceNumber } from "@/lib/weaponShelf";
import type { RankingArchive } from "@/lib/rankingArchive";
import type { Loadout } from "@/lib/loadouts";

const btn="min-h-11 rounded-md border border-white/20 px-3 font-semibold disabled:opacity-40";
const fmt=(n:number)=>Math.abs(n).toLocaleString("en-US",{maximumFractionDigits:4});

function Editor({archive,pair,current}:{archive:RankingArchive;pair:WatchPair;current?:PriceWatch}){
  const [value,setValue]=useState(current?.target??"");
  const [error,setError]=useState("");
  const full=!current && archive.watches.length>=watchLimit;
  return <div className="space-y-1">
    <div className="flex flex-wrap items-end gap-2">
      <label className="min-w-0 grow">Target · {pair.unit}
        <input aria-label={"Target price for "+pair.item.name+" in "+pair.unit} className="mt-1 block min-h-11 w-full rounded border border-white/20 bg-zinc-950 px-2 text-base"
          inputMode="decimal" maxLength={24} placeholder="Max net cost" value={value} onChange={e=>{setValue(e.target.value);setError("");}}/>
      </label>
      <button className={btn+" text-cyan-100"} disabled={full||!value.trim()||current?.target===value.trim()} onClick={()=>{
        try{
          const next={...pair,target:value};
          const rows=readWatches(current?archive.watches.map(w=>w===current?next:w):[next,...archive.watches]);
          archive.saveWatches(rows);
          window.gtag?.("event","gear_price_target_save",{tool:"support_gems"});
        }catch{setError("Use a non-negative target with up to 9 whole digits and 4 decimals.");}
      }}>{current?"Update target":"Set target"}</button>
    </div>
    {full && <p>Remove a price target first. Limit {watchLimit} per character.</p>}
    {error && <p role="alert" className="text-amber-200">{error}</p>}
  </div>;
}

export function WatchInput({archive,pair,draft}:{archive:RankingArchive;pair:WatchPair;draft?:string}){
  let id:string;
  try{id=watchKey(pair);}catch{return <p className="col-span-full text-amber-200">Fix DPS values to set a target.</p>;}
  const current=archive.watches.find(w=>watchKey(w)===id);
  let gap=null;
  if(current && draft!==undefined){
    try{const cost=priceNumber(draft);if(cost!==null)gap=priceGap(cost,current.target);}catch{/* 报价框已提示错误。 */}
  }
  return <details className="col-span-full min-w-0">
    <summary className="cursor-pointer py-2 text-cyan-100">
      {current?"Target ≤ "+current.target+" "+pair.unit:"Set price target"}
      {gap!==null && (gap<=0?" · Unsaved quote meets target":" · Unsaved quote is "+fmt(gap)+" above target")}
    </summary>
    <Editor key={id+":"+current?.target} archive={archive} pair={pair} current={current}/>
    <p className="mt-1 text-xs text-zinc-300">Tracks this pair and DPS values ({pair.from||"?"} → {pair.to||"?"}). Save a plan to record a quote. Check Price targets above Gear swap inputs when you return.</p>
  </details>;
}

export function WatchSummary({archive,list,temporary}:{archive:RankingArchive;list:Loadout[];temporary:boolean}){
  const [removing,setRemoving]=useState("");
  const [hitsOnly,setHitsOnly]=useState(false);
  if(!archive.watches.length)return null;
  const rows=watchResults(archive.watches,archive.records,list);
  const hits=rows.filter(r=>r.hit);
  return <details id="price-targets" className="scroll-mt-40 mt-3 rounded-lg border border-cyan-200/30 bg-cyan-950/25 px-3 text-sm"
    onToggle={e=>{if(e.currentTarget.open)window.gtag?.("event","gear_price_targets_open",{tool:"support_gems"});}}>
    <summary className="cursor-pointer py-3 font-bold text-cyan-100">Price targets · {hits.length} of {rows.length} met</summary>
    <p className="text-zinc-300">Based on the latest saved net cost per pair and currency. Verify prices in game. No live feed or background alerts.</p>
    {temporary && <p role="alert">Temporary only. Export your character before leaving.</p>}
    <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={hitsOnly} onChange={e=>setHitsOnly(e.target.checked)}/>Only met targets</label>
    {hitsOnly && !hits.length && <p className="pb-3">No saved quotes meet these targets.</p>}
    <ul className="max-h-96 divide-y divide-white/15 overflow-y-auto">
      {(hitsOnly?hits:rows).map(({w,quote,hit,gap,reason})=>{
        const id=watchKey(w);
        return <li key={id} className="space-y-1 break-words py-3">
          <strong>{w.base.name} → {w.item.name} · {w.from||"?"} → {w.to||"?"} DPS</strong>
          <p>Target ≤ {w.target} {w.unit}</p>
          <p className={hit?"font-bold text-cyan-100":"text-amber-200"}>{reason || (hit?"Target met"+(gap?" · "+fmt(gap)+" below target":" · Exact match"):fmt(gap!)+" above target")}</p>
          {quote && <p>Saved {fmt(quote.cost)} {w.unit} · {new Date(quote.time).toLocaleString()} · {quote.title}</p>}
          <details>
            <summary className="cursor-pointer py-2 text-cyan-100">Manage target</summary>
            <Editor key={w.target} archive={archive} pair={w} current={w}/>
            <div className="mt-2 flex flex-wrap gap-2">
              {removing===id?<><button className={btn} onClick={()=>setRemoving("")}>Keep</button>
                <button className={btn+" text-amber-200"} onClick={()=>{archive.saveWatches(archive.watches.filter(v=>v!==w));setRemoving("");}}>Confirm removal</button></>:
                <button className={btn} onClick={()=>setRemoving(id)}>Remove target</button>}
            </div>
          </details>
        </li>;
      })}
    </ul>
  </details>;
}
