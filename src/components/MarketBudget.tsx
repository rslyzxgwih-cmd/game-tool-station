"use client";

import {useEffect,useState} from "react";
import {budgetKey,convert,orbNames,positive,readBudget,stale,type Budget,type Orb,type Rates} from "@/lib/marketBudget";

const input="mt-1 block w-full rounded border border-zinc-600 bg-zinc-950 p-3 text-white";
const button="min-h-11 rounded border border-cyan-200/50 px-3 font-semibold text-cyan-200 hover:bg-cyan-100/10 disabled:opacity-50";
const day=(time:number)=>new Date(time).toISOString().slice(0,10);

function stored(){
  try{return readBudget(JSON.parse(localStorage.getItem(budgetKey)||"null"))}catch{return null}
}

export function ImportBudget({unit,apply}:{unit:string;apply:(value:string)=>void}){
  const [budget,set]=useState<Budget|null>(null);
  useEffect(()=>{
    const sync=()=>set(stored());
    sync();
    window.addEventListener("storage",sync);
    window.addEventListener("pageshow",sync);
    return ()=>{window.removeEventListener("storage",sync);window.removeEventListener("pageshow",sync)};
  },[]);
  return <div className="my-3 flex flex-wrap items-center gap-3 text-sm">
    <a href="/tools/market#converter" target="_blank" rel="noopener" className="text-cyan-200 underline">Convert currency in a new tab ↗</a>
    {budget && <>
      <span>{budget.league} · {budget.amount} ex · {day(budget.time)} UTC</span>
      {stale(budget.time)?<span>Refresh this budget before importing.</span>:unit==="Exalted Orb"?
        <button type="button" className={button} onClick={()=>{
          const latest=stored();
          set(latest);
          if(latest && !stale(latest.time) && latest.time===budget.time && latest.league===budget.league && latest.amount===budget.amount) apply(latest.amount);
        }}>Use {budget.amount} ex as limit</button>:<span>Import available in Exalted Orb only.</span>}
    </>}
  </div>
}

export function Converter({league}:{league:string}){
  const [rates,setRates]=useState<Rates|null>();
  const [unit,select]=useState<Orb>("Divine Orb");
  const [amount,change]=useState("1");
  const [budget,set]=useState<Budget|null>(stored);
  const [error,fail]=useState(false);
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/market?"+new URLSearchParams({league,category:"currency"}),{signal:controller.signal})
      .then(res=>{if(!res.ok)throw Error();return res.json()})
      .then(data=>{if(!controller.signal.aborted)setRates(data.league===league?data.rates:null)})
      .catch(()=>{if(!controller.signal.aborted)setRates(null)});
    return ()=>controller.abort();
  },[league,attempt]);
  function save(next:Budget|null){
    try{
      if(next)localStorage.setItem(budgetKey,JSON.stringify(next));
      else localStorage.removeItem(budgetKey);
      set(next);fail(false);
    }catch{fail(true)}
  }
  const ex=rates && convert(amount,unit,"Exalted Orb",rates);
  const limit=ex?ex.toFixed(4).replace(/\.?0+$/,""):"";
  return <section className="my-5 rounded-lg border border-cyan-900 bg-cyan-950/20 p-4 text-sm">
    <h2 className="text-lg font-bold">Currency converter & gear budget</h2>
    {rates===undefined?<p role="status">Loading rates…</p>:!rates?
      <p>No common dated rates. <button className={button} onClick={()=>{setRates(undefined);retry(n=>n+1)}}>Retry rates</button></p>:<>
      <p className="my-2 text-zinc-300">{league} · {day(rates.time)} UTC · POE2 Scout reference rates
        {stale(rates.time) && <strong className="text-amber-200"> · Over 48 hours old, saving disabled</strong>}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>Amount<input className={input} inputMode="decimal" maxLength={14} value={amount} onChange={e=>change(e.target.value)}/></label>
        <label>From currency<select className={input} value={unit} onChange={e=>select(e.target.value as Orb)}>
          {orbNames.map(name=><option key={name}>{name}</option>)}
        </select></label>
      </div>
      {positive(amount)?<div role="status" className="my-4 grid gap-2 sm:grid-cols-3">
        {orbNames.map(name=>{
          const result=convert(amount,unit,name,rates);
          return <p className="rounded bg-black/40 p-3" key={name}>{name}<strong className="block break-all text-lg text-amber-100">{result===null?"Unavailable":result<0.0001?"<0.0001":result.toLocaleString("en-US",{maximumFractionDigits:4})}</strong></p>
        })}
      </div>:<p role="alert" className="py-3">Enter a positive amount with up to 9 whole digits and 4 decimals.</p>}
      {positive(limit)?<button className={button} disabled={stale(rates.time)} onClick={()=>{if(!stale(rates.time))save({league,amount:limit,time:rates.time})}}>
        {budget?"Replace saved limit with ":"Save gear limit of "}{limit} ex</button>:positive(amount)&&<p>Outside the supported budget range.</p>}
    </>}
    {budget && <p className="mt-2">Saved limit · {budget.amount} ex · {budget.league} · {day(budget.time)} UTC <button className="min-h-11 px-2 underline" onClick={()=>save(null)}>Clear limit</button></p>}
    {error && <p role="alert">Storage unavailable. Your change was not saved.</p>}
    <p className="mt-2 text-zinc-300">One limit per browser. Apply it manually in <a className="underline" href="/tools/weapon-dps">weapon rankings</a> or loadout rankings with Exalted Orb selected. Check the league first.</p>
  </section>
}
