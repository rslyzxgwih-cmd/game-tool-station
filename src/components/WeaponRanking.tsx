import { ImportBudget } from "./MarketBudget";
import { useState } from "react";
import { currencies, candidateKey, metrics, rankWeapons, type Favorite, type Metric, type Price } from "@/lib/weaponShelf";
import type { Weapon } from "@/lib/weaponDps";

const input="mt-1 block min-h-11 w-full min-w-0 rounded-md border border-white/20 bg-zinc-950 px-2 text-base";
const fmt=(v:number)=>v.toLocaleString("en-US",{maximumFractionDigits:4});
const metricNames={total:"Total",physical:"Physical",elemental:"Elemental",chaos:"Chaos"};

export function WeaponRanking({base,favorites,initialUnit,choose,addTarget}:{
  addTarget:(name:string,price:Price)=>void;base:Weapon;favorites:Favorite[];initialUnit:Price["unit"];choose:(f:Favorite,price:Price)=>void;
}){
  const [quotes,setQuotes]=useState(new Map<string,string>());
  const [dates,setDates]=useState(new Map<string,number>());
  const [unit,setUnit]=useState(initialUnit);
  const [pending,setPending]=useState<Price["unit"]>();
  function switchCurrency(next:Price["unit"]) {
    setUnit(next);setDates(new Map());setQuotes(new Map());setBudget("");setPending(undefined);
  }
  const [metric,setMetric]=useState<Metric>("total");
  const [budget,setBudget]=useState("");
  const [byCost,setByCost]=useState(false);
  const [gainsOnly,setGainsOnly]=useState(false);
  let result:ReturnType<typeof rankWeapons>=null;
  let error="";
  try {result=rankWeapons(base,favorites,quotes,metric,byCost,budget,gainsOnly);}
  catch {error="Enter a non-negative budget with up to 9 whole digits and 4 decimals.";}
  const invalid=new Set(result?.rows.filter(r=>r.invalid).map(r=>r.key));
  const title=metricNames[metric]+" DPS";
  return <section className="space-y-4 rounded-xl border border-cyan-300/25 bg-zinc-900/60 p-4 sm:p-5">
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-cyan-200">Weapon A · {result?fmt(result.start)+" "+title:"Baseline"}</p>
      <h2 className="mt-1 text-xl font-bold">Rank favorite weapons</h2>
      <p className="mt-1 text-zinc-300">Compare every favorite with A. Enter net upgrade costs in one currency. Changing A or the ranking currency clears these temporary quotes and budget.</p>
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <label className="min-w-0">Damage
        <select className={input} value={metric} onChange={e=>setMetric(e.target.value as Metric)}>
          {metrics.map(m=><option value={m} key={m}>{metricNames[m]}</option>)}
        </select>
      </label>
      <label className="min-w-0">Rank by
        <select className={input} value={byCost?"cost":"dps"} onChange={e=>setByCost(e.target.value==="cost")}>
          <option value="dps">Highest DPS</option><option value="cost">Cost per DPS</option>
        </select>
      </label>
      <label className="min-w-0">Ranking currency
        <select className={input} value={unit} onChange={e=>{
          const next=e.target.value as Price["unit"];
          if(budget || Array.from(quotes.values()).some(Boolean)) setPending(next);
          else switchCurrency(next);
        }}>{currencies.map(c=><option key={c}>{c}</option>)}</select>
      </label>
      <label className="min-w-0">Max net cost
        <input className={input} inputMode="decimal" maxLength={24} value={budget} placeholder="No limit" aria-invalid={!!error} onChange={e=>setBudget(e.target.value)}/>
      </label>
    </div>
    <ImportBudget unit={unit} apply={setBudget}/>
    {pending && <div role="alert" className="rounded-md border border-amber-300/40 p-3">
      <p>Switching to {pending} clears the ranking prices and budget in {unit}.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button className="min-h-11 rounded border border-white/30 px-3" onClick={()=>setPending(undefined)}>Keep current prices</button>
        <button className="min-h-11 rounded bg-amber-200 px-3 font-semibold text-zinc-950" onClick={()=>switchCurrency(pending)}>Clear and switch</button>
      </div>
    </div>}
    <details className="rounded-md border border-white/15 bg-black/25 px-3">
      <summary className="cursor-pointer py-3 font-semibold text-cyan-100">Enter net costs · {unit}</summary>
      <div className="grid max-h-72 gap-x-5 gap-y-2 overflow-y-auto pb-3 sm:grid-cols-2">
        {favorites.map(f=>{
          const key=candidateKey(f);
          return <label key={key} className="grid min-w-0 grid-cols-2 items-center gap-x-2">
            <span className="break-words">{f.name}</span>
            <input className={input+" aria-invalid:border-amber-300"} aria-label={"Net cost for "+f.name} inputMode="decimal"
              placeholder="Unknown" maxLength={24} value={quotes.get(key)??""} aria-invalid={invalid.has(key)}
              onChange={e=>{
                const value=e.target.value;
                setQuotes(new Map(quotes).set(key,value));
                const next=new Map(dates);
                if(value.trim())next.set(key,Date.now());else next.delete(key);
                setDates(next);
              }}/>
            {invalid.has(key) && <span className="col-span-2 text-amber-200">Check the price. Example: 12.5</span>}
          </label>;
        })}
      </div>
    </details>
    <label className="flex min-h-11 items-center gap-2">
      <input type="checkbox" className="size-4" checked={byCost||gainsOnly} disabled={byCost} onChange={e=>setGainsOnly(e.target.checked)}/>
      Only show gains in {title}
    </label>
    {error && <p role="alert" className="text-amber-200">{error}</p>}
    {result && <>
      <p role="status" className="text-zinc-300">{result.ranked.length} of {favorites.length} shown · {title}
        {byCost?" · Lowest cost per extra point first.":""}
        {(byCost || budget.trim())?" Only valid prices qualify.":""}
        {invalid.size>0?" Check the highlighted prices above.":""}</p>
      {result.ranked.length===0 && <p className="text-amber-100">No matches. Check prices, budget and damage filters.</p>}
      <ol className="max-h-[30rem] divide-y divide-white/10 overflow-y-auto">
        {result.ranked.map(({f,key,score,gain,cost,rate,invalid,amount},i)=>
          <li key={key} className="flex flex-wrap items-center gap-3 py-3">
            <span className="text-xs tabular-nums text-zinc-400">#{i+1}</span>
            <div className="min-w-0 flex-1 basis-40">
              <strong className="break-words">{f.name}</strong>
              <p className="tabular-nums">{fmt(score)} DPS <span className={gain>0?"text-cyan-200":gain<0?"text-amber-200":"text-zinc-400"}>
                ({gain>0?"+":""}{fmt(gain)} vs A)</span></p>
              <p className="text-xs leading-5 text-zinc-300">{invalid?"Invalid price":cost===null?"Price unknown":fmt(cost)+" "+unit}
                {rate!==null?" · "+(rate>0 && rate<0.0001?"<0.0001":fmt(rate))+" per extra DPS":""}</p>
            </div>
            <button className="min-h-11 rounded-md border border-amber-200/40 px-3 font-semibold text-amber-100 disabled:opacity-40" disabled={invalid}
              aria-label={"Add "+f.name+" to shopping list"} onClick={()=>addTarget(f.name,{unit,amount,quotedAt:dates.get(key)})}>Add to list</button>
            <button disabled={invalid} className="min-h-11 rounded-md border border-cyan-200/40 px-3 font-bold text-cyan-100 disabled:opacity-40"
              aria-label={"Compare "+f.name+" as Weapon B"} onClick={()=>choose(f,{unit,amount,quotedAt:dates.get(key)})}>Use as B</button>
          </li>)}
      </ol>
      <p className="text-xs text-zinc-400">Add to list saves the name and current net cost separately from temporary quotes. Use as B opens the full comparison with this quote. The main upgrade cost uses total DPS.</p>
    </>}
  </section>;
}
