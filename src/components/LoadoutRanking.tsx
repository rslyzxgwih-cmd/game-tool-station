import { ImportBudget } from "./MarketBudget";
import { WatchInput } from "./PriceTargets";
import { PriceHistory } from "./PriceHistory";
import { quoteTrends } from "@/lib/quoteTrends";
import { RankingContext, SaveRanking } from "./PlanHistory";
import { resumeRanking } from "@/lib/rankingArchive";
import { useContext, useState } from "react";
import { currencies, priceNumber, type Price } from "@/lib/weaponShelf";
import { loadoutKey, rankLoadouts, type Estimate, type SortMode } from "@/lib/loadoutRanking";
import type { Loadout } from "@/lib/loadouts";
import type { Entry } from "@/lib/planner";

const field="mt-1 block min-h-11 w-full min-w-0 rounded border border-white/20 bg-zinc-950 px-2 text-base aria-invalid:border-amber-300";
const fmt=(n:number)=>n!==0 && Math.abs(n)<0.0001?"<0.0001":n.toLocaleString("en-US",{maximumFractionDigits:4});
const invalid=(s:string)=>{try{priceNumber(s);return false;}catch{return true;}};
type Unit=Price["unit"];
export type RankedSwap=Price & {from:string;to:string;name:string};

export function LoadoutRanking({selected,base,list,entries,level,review}:{
  selected:string;base:Loadout;list:Loadout[];entries:Entry[];level:number;review:(row:RankedSwap)=>void;
}){
  const archive=useContext(RankingContext);
  const [initial]=useState(()=>archive?.restore);
  const [restored]=useState(()=>initial && resumeRanking(initial,list));
  const [start,setStart]=useState(initial?.start??"");
  const [unit,setUnit]=useState<Unit>(initial?.unit??currencies[0]);
  const [mode,setMode]=useState<SortMode>(initial?.mode??"risk");
  const [strict,setStrict]=useState(initial?.strict??false);
  const [budgets,setBudgets]=useState<Partial<Record<Unit,string>>>(initial?.budgets??{});
  const [edited,setEdited]=useState(new Set<string>());
  const [prices,setPrices]=useState(()=>restored?.prices??new Map<string,string>());
  const [scores,setScores]=useState(()=>restored?.scores??new Map<string,string>());
  const budget=budgets[unit]??"";
  const badStart=invalid(start),badBudget=invalid(budget);
  const estimates=new Map<string,Estimate>();
  for(const item of list){
    const key=loadoutKey(item);
    estimates.set(key,{dps:scores.get(key)??"",amount:prices.get(unit+key)??""});
  }
  const {rows,ranked}=rankLoadouts(base,list,entries,level,estimates,badStart?"":start,badBudget?"":budget,mode,strict);
  const trends=quoteTrends(archive?.records??[],base,list,unit,estimates,edited,start,badBudget?"":budget);
  return <details id="all-alternatives" className="scroll-mt-40 mb-4 rounded-lg border border-cyan-300/25 bg-cyan-950/20 px-3 text-sm"
    onToggle={e=>{if(e.currentTarget.open)window.gtag?.("event","gear_rank_open",{tool:"support_gems"});}}>
    <summary className="cursor-pointer py-3 font-bold text-cyan-100">Rank all alternatives · {rows.length}</summary>
    {initial && <p className="mb-3 break-words text-amber-100" role="status">Restored {initial.title} · {new Date(initial.time).toLocaleString()}. Verify old prices before buying.{restored?.skipped.length?" Skipped: "+restored.skipped.join(", "):""}</p>}
    <p className="mb-3 break-words">Baseline · {base.name}. Use From above to change it. Changing the baseline clears unsaved estimates. Save a plan to keep prices and budgets across visits.</p>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <label className="min-w-0">Baseline weapon DPS
        <input className={field} inputMode="decimal" placeholder="Unknown" maxLength={24} value={start} aria-invalid={badStart} onChange={e=>setStart(e.target.value)}/>
      </label>
      <label className="min-w-0">Quote currency
        <select className={field} value={unit} onChange={e=>setUnit(e.target.value as Unit)}>
          {currencies.map(c=><option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="min-w-0">Max swap cost
        <input className={field} inputMode="decimal" placeholder="No limit" maxLength={24} value={budget} aria-invalid={badBudget} onChange={e=>setBudgets({...budgets,[unit]:e.target.value})}/>
      </label>
      <label className="min-w-0">Sort alternatives
        <select className={field} value={mode} onChange={e=>setMode(e.target.value as SortMode)}>
          <option value="risk">Loss checks first</option><option value="damage">Highest DPS change</option>
          <option value="rate">Cost per extra DPS</option><option value="cost">Lowest net cost</option>
        </select>
      </label>
    </div>
    <ImportBudget unit={unit} apply={amount=>setBudgets({...budgets,[unit]:amount})}/>
    <div className="my-3 max-h-72 divide-y divide-white/10 overflow-y-auto">
      {rows.map(({item,key,dps,amount})=><div key={key} className="grid grid-cols-2 items-end gap-2 py-2 sm:grid-cols-3">
        <strong className="col-span-2 min-w-0 self-center break-words sm:col-span-1">{item.name}</strong>
        <label className="min-w-0">Weapon DPS
          <input className={field} aria-label={"DPS for "+item.name} inputMode="decimal" placeholder="Unknown" maxLength={24} value={dps}
            aria-invalid={invalid(dps)} onChange={e=>setScores(new Map(scores).set(key,e.target.value))}/>
        </label>
        <label className="min-w-0">Net cost
          <input className={field} aria-label={"Price for "+item.name} inputMode="decimal" placeholder="Unknown" maxLength={24} value={amount}
            aria-invalid={invalid(amount)} onChange={e=>{
              setEdited(new Set(edited).add(unit+key));
              setPrices(new Map(prices).set(unit+key,e.target.value));
            }}/>
        </label>
        {archive && <WatchInput archive={archive} pair={{base,item,from:start,to:dps,unit}} draft={edited.has(unit+key)?amount:undefined}/>}
      </div>)}
    </div>
    <PriceHistory trends={trends} unit={unit}/>
    <SaveRanking onSaved={()=>setEdited(new Set())} capture={title=>({
      title,time:Date.now(),pinned:false,base,selected,start,unit,mode,strict,budgets,
      rows:rows.map(({item,key,dps})=>({item,dps,prices:Object.fromEntries(currencies.map(c=>[c,prices.get(c+key)??""]))}))
    })}/>
    <p className="text-zinc-300">Loss checks put fully checked swaps first, then incomplete data, then known losses. Ties favor fewer skill gaps. A budget requires a price. Cost per DPS requires a positive gain. Compare weapon DPS only, without skill modifiers.</p>
    <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={strict} onChange={e=>setStrict(e.target.checked)}/>Only complete checks with no new losses</label>
    {(badBudget||badStart||rows.some(r=>r.invalid)) && <p role="alert" className="text-amber-200">Check highlighted values. Use up to 9 whole digits and 4 decimals. Invalid entries are excluded.</p>}
    {!badStart && !badBudget && <>
      <p role="status">{ranked.length} of {rows.length} alternatives · {unit}</p>
      {!ranked.length && <p className="my-3 text-amber-100">No match. Check the budget, prices, DPS values and coverage filter.</p>}
      <ol className="max-h-96 divide-y divide-white/10 overflow-y-auto">
        {ranked.map((r,index)=><li key={r.key} className="flex flex-wrap items-center gap-3 py-3">
          <div className="min-w-0 flex-1 basis-56 space-y-1">
            <strong className="break-words">#{index+1} · {r.item.name}</strong>
            <p className={r.risk?"text-amber-200":"text-cyan-100"}>{r.risk?"Review losses":r.tier?"Partial checks":"No new losses detected"} · {r.lost} newly short · {r.gained} newly met</p>
            <p>{r.cost===null?"Unpriced":fmt(r.cost)+" "+unit} · {r.damage?(r.damage.delta>0?"+":"")+fmt(r.damage.delta)+" DPS":"DPS unknown"}
              {r.damage?.rate!=null?" · "+fmt(r.damage.rate)+" per extra DPS":""}</p>
            {r.impact.lines.map(l=><p key={l.label} className={l.delta<0?"text-amber-200":"text-zinc-300"}>{l.label} · {l.detail}</p>)}
            {r.impact.partial && <p className="text-zinc-400">{r.impact.checked}/{entries.length} skills checked · {r.impact.covered}/4 resistances</p>}
          </div>
          <button className="min-h-11 rounded border border-cyan-200/40 px-3 font-semibold text-cyan-100" aria-label={"Compare with "+r.item.name}
            onClick={()=>review({name:r.item.name,from:start,to:r.dps,amount:r.amount,unit})}>Compare</button>
        </li>)}
      </ol>
      <p className="pb-3 text-xs text-zinc-400">Compare replaces the To selection and the temporary values in upgrade analysis.</p>
    </>}
  </details>;
}
