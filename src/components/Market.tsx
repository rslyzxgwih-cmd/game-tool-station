"use client";

import { useEffect, useState } from "react";
import { categories, compareOffer, lookup, watchKey, type Snapshot } from "@/lib/market";

const field="block w-full mt-2 rounded border border-zinc-600 bg-zinc-950 px-3 py-3 text-white";
const button="rounded border border-amber-300/50 px-4 py-3 text-sm font-bold text-amber-200 hover:bg-amber-200/10";
const price=new Intl.NumberFormat("en-US",{maximumSignificantDigits:5});
const date=(time:number)=>new Date(time).toISOString().slice(0,10);

export function Market(){
  const [category,setCategory]=useState("weapon");
  const [league,setLeague]=useState("");
  const [data,setData]=useState<Snapshot>();
  const [failed,setFailed]=useState(false);
  const [attempt,retry]=useState(0);
  const [leagues,setLeagues]=useState<string[]>([]);
  useEffect(()=>{
    const controller=new AbortController();
    const params=new URLSearchParams({category,league});
    fetch("/api/market?"+params,{signal:controller.signal})
      .then(res=>{if(!res.ok) throw Error(); return res.json()})
      .then((result:Snapshot)=>{
        if(!controller.signal.aborted){
          setLeagues(result.leagues);
          setData(result);
        }
      }).catch(()=>{if(!controller.signal.aborted) setFailed(true)});
    return ()=>controller.abort();
  },[category,league,attempt]);
  function reset(){setData(undefined);setFailed(false)}
  return <section className="my-8">
    <div className="grid gap-4 sm:grid-cols-2">
      <label>League<select className={field} value={league || data?.league || leagues[0] || ""} onChange={e=>{reset();setLeague(e.target.value)}}>
        {!leagues.length && <option value="">Current league</option>}
        {leagues.map(v=><option key={v}>{v}</option>)}
      </select></label>
      <label>Item group<select className={field} value={category} onChange={e=>{if(data) setLeague(data.league);reset();setCategory(e.target.value)}}>
        {Object.entries(categories).map(([v,label])=><option key={v} value={v}>{label}</option>)}
      </select></label>
    </div>
    {failed ? <div role="alert" className="my-6">Prices unavailable for this selection. <button className={button} onClick={()=>{reset();setLeague("");retry(n=>n+1)}}>Retry current league</button> or <a className="underline" href="https://poe2scout.com/">visit POE2 Scout</a>.</div>
      : data && !data.rows.length ? <p role="status" className="py-8">POE2 Scout has no items for this league and group. Try another selection.</p>
      : data ? <Results key={watchKey(data.league,data.category)} data={data}/> : <p role="status" className="py-8">Loading dated prices…</p>}
  </section>
}

function Results({data}:{data:Snapshot}){
  const key=watchKey(data.league,data.category);
  const [query,search]=useState("");
  const [only,setOnly]=useState(false);
  const [offer,setOffer]=useState("");
  const [error,setError]=useState(false);
  const [saved,setSaved]=useState<number[]>(()=>{
    try{
      const value=JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(value)?value.filter(Number.isSafeInteger):[];
    }catch{return []}
  });
  function toggle(id:number){
    const next=saved.includes(id)?saved.filter(n=>n!==id):[...saved,id];
    setSaved(next);
    try{localStorage.setItem(key,JSON.stringify(next));setError(false)}catch{setError(true)}
  }
  const term=lookup(query);
  const rows=data.rows.filter(r=>(!only || saved.includes(r.id)) && (r.name+" "+r.base).toLowerCase().includes(term))
    .sort((a,b)=>Number(saved.includes(b.id))-Number(saved.includes(a.id)) || a.name.localeCompare(b.name));
  return <>
    <div className="my-5 grid gap-4 md:grid-cols-[2fr_1fr]">
      <label>Unique name or base type<textarea rows={1} className={field} placeholder="Search or paste an English unique tooltip" value={query} onChange={e=>search(e.target.value)}/></label>
      <label>Seller’s price in Exalted Orbs<input type="number" min="0" step="any" className={field} placeholder="Optional" value={offer} onChange={e=>setOffer(e.target.value)}/></label>
    </div>
    {offer && compareOffer(offer,1)===null && <p role="alert">Enter a positive price.</p>}
    <div className="flex flex-wrap items-center justify-between gap-2 border-y border-zinc-700 py-3">
      <span role="status">{rows.length} of {data.rows.length} items · Exalted Orbs · UTC</span>
      <label className="cursor-pointer py-2"><input type="checkbox" checked={only} onChange={e=>setOnly(e.target.checked)}/> Watchlist only</label>
    </div>
    {error && <p role="alert">Browser storage is blocked. Changes last only in this view.</p>}
    {!rows.length && <p className="py-6">No matches. Check the item group or <button className="underline" onClick={()=>{search("");setOnly(false)}}>clear filters</button>.</p>}
    <div className="max-h-[65vh] overflow-y-auto" tabIndex={0} aria-label="Price results">
    {rows.map(row=>{
      const latest=row.points.at(-1), first=row.points[0];
      const difference=compareOffer(offer,latest?.price);
      const watched=saved.includes(row.id);
      return <article key={row.id} className="grid items-center gap-3 border-b border-zinc-800 py-5 pr-3 sm:grid-cols-[1fr_1fr_auto]">
        <div><h2 className="font-bold text-amber-100">{row.name}</h2><p className="text-sm text-zinc-400">{row.base}</p></div>
        <div className="text-sm">
          {latest ? <>
            <strong className="text-lg">{price.format(latest.price)} ex</strong> · {date(latest.time)}
            {Date.now()-latest.time>48*3600000 && <span className="block text-amber-300">Over 48 hours old</span>}
            {difference!==null && <p className="text-cyan-200">Offer {Math.abs(difference).toFixed(1)}% {difference<0?"below":difference>0?"above":"from"} reference</p>}
            <details><summary className="cursor-pointer py-2 text-zinc-300">{row.points.length>1 ? ((latest.price/first.price-1)*100).toFixed(1)+"% since "+date(first.time) : "One observation"} · History</summary>
              {row.points.map(p=><p key={p.time}>{date(p.time)} · {price.format(p.price)} ex</p>)}
            </details>
          </> : "No dated price"}
        </div>
        <button className={button} aria-pressed={watched} aria-label={(watched?"Unwatch ":"Watch ")+row.name} onClick={()=>toggle(row.id)}>{watched?"★ Saved":"☆ Watch"}</button>
      </article>
    })}</div>
  </>
}
