"use client";

import { watchIds, watchSubtotal, shoppingNote } from "@/lib/marketTrends";
import { History, Movers } from "./MarketTrends";
import { gearKey,readGear } from "@/lib/marketGear";
import { GearEditor,OwnedGroup,useGear } from "./MarketGear";
import { Converter } from "./MarketBudget";
import { Routes } from "./GearLab";
import { positive, targetState } from "@/lib/marketBudget";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { categories, compareOffer, lookup, watchKey, type Snapshot } from "@/lib/market";

const field="block w-full mt-2 rounded border border-zinc-600 bg-zinc-950 px-3 py-3 text-white";
const button="rounded border border-amber-300/50 px-4 py-3 text-sm font-bold text-amber-200 hover:bg-amber-200/10";
const price=new Intl.NumberFormat("en-US",{maximumSignificantDigits:5});
const date=(time:number)=>new Date(time).toISOString().slice(0,10);

type MarketReport=(action:"search"|"target")=>void;
const MarketAction=createContext<MarketReport>(()=>{});
export function Market(){
  const report=useRef<MarketReport|undefined>(undefined);
  useEffect(()=>{report.current??=window.claimMarketGuide?.()},[]);
  const [view,setView]=useState(0);
  const center=view!==0;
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
  const active=league || data?.league || leagues[0];
  return <MarketAction.Provider value={action=>report.current?.(action)}><section className="my-8">
    <Routes key={active||"current"}/>
    <div className="mb-4 flex flex-wrap gap-2">{["Browse prices","My watchlist · All groups","My gear"].map((label,i)=><button type="button" className={button+" aria-pressed:bg-amber-200/15"} aria-pressed={view===i} key={label} onClick={()=>setView(i)}>{label}</button>)}</div>
    <div className="grid gap-4 sm:grid-cols-2">
      <label>League<select className={field} value={league || data?.league || leagues[0] || ""} onChange={e=>{reset();setLeague(e.target.value)}}>
        {!leagues.length && <option value="">Current league</option>}
        {leagues.map(v=><option key={v}>{v}</option>)}
      </select></label>
      {!center && <label>Item group<select className={field} value={category} onChange={e=>{if(data) setLeague(data.league);reset();setCategory(e.target.value)}}>
        {Object.entries(categories).map(([v,label])=><option key={v} value={v}>{label}</option>)}
      </select></label>}
    </div>
    <div id="converter">{(league || data?.league || leagues[0]) && <Converter key={league || data?.league || leagues[0]} league={league || data?.league || leagues[0]}/>}</div>
    {center && active ? <WatchCenter key={active+":"+view} owned={view===2} league={active} current={data}/> : failed ? <div role="alert" className="my-6">Prices unavailable for this selection. <button className={button} onClick={()=>{reset();setLeague("");retry(n=>n+1)}}>Retry current league</button> or <a className="underline" href="https://poe2scout.com/">visit POE2 Scout</a>.</div>
      : data && !data.rows.length ? <p role="status" className="py-8">POE2 Scout has no items for this league and group. Try another selection.</p>
      : data ? <Results key={watchKey(data.league,data.category)} data={data}/> : <p role="status" className="py-8">Loading dated prices…</p>}
  </section></MarketAction.Provider>
}

function WatchCenter({league,current,owned}:{owned:boolean;league:string;current?:Snapshot}){
  const [groups]=useState(()=>{
    try{
      return Object.keys(categories).filter(key=>owned?readGear(localStorage.getItem(gearKey(league,key))).length:watchIds(localStorage.getItem(watchKey(league,key))).length);
    }catch{return null}
  });
  const [loaded,setLoaded]=useState<Record<string,Snapshot|null>>({});
  const [retry,refresh]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    for(const category of groups??[]){
      if(current?.category===category && current.league===league)continue;
      const params=new URLSearchParams({league,category});
      fetch("/api/market?"+params,{signal:controller.signal})
        .then(async res=>{
          if(!res.ok)throw Error();
          const result:Snapshot=await res.json();
          if(result.category!==category || result.league!==league)throw Error();
          if(!controller.signal.aborted)setLoaded(old=>({...old,[category]:result}));
        }).catch(()=>{if(!controller.signal.aborted)setLoaded(old=>({...old,[category]:null}))});
    }
    return ()=>controller.abort();
  },[league,current,groups,retry]);
  if(!groups)return <p role="alert">Cannot read saved groups. Check browser storage. Existing records were left untouched.</p>;
  if(!groups.length)return <p role="status">{owned?"No owned gear":"No saved items"} for {league}. Choose Browse prices and select Watch{owned?", then Record as owned":""} to start.</p>;
  return <section>
    <h2 className="mb-2 text-xl font-bold">{owned?"My gear":"My watchlist"} · {league}</h2>
    <p className="text-sm text-zinc-300">Saved on this browser. Prices in Exalted Orbs, dates in UTC. Removing a watch clears its target.</p>
    {owned && <p className="mt-2 text-sm text-cyan-100">Each group uses the latest quotes up to 48 hours old. Cost comparisons also require a recorded purchase price. One-day change uses the current quantity and consecutive daily quotes. Estimates ignore individual rolls. Removing a watch does not remove gear.</p>}
    {groups.map(category=>{
      const result=current?.category===category && current.league===league?current:loaded[category];
      return <section className="my-5" key={category}>
        <h3 className="mb-2 border-b border-amber-100/20 pb-2 font-bold text-amber-100">{categories[category as keyof typeof categories]}</h3>
        {owned && <OwnedGroup storageKey={gearKey(league,category)} rows={result?.rows??[]}/>}
        {result===null?<p role="alert">Prices unavailable. <button className={button} onClick={()=>refresh(n=>n+1)}>Retry</button></p>
          :result?(owned?null:<Results data={result} center/>):<p role="status">Loading watched prices…</p>}
      </section>
    })}
  </section>;
}

function Results({data,center=false}:{data:Snapshot;center?:boolean}){
  const report=useContext(MarketAction);
  const key=watchKey(data.league,data.category);
  const inventory=useGear(gearKey(data.league,data.category));
  const [query,search]=useState("");
  const [only,setOnly]=useState(false);
  const [offer,setOffer]=useState("");
  const [error,setError]=useState(false);
  const [saved,setSaved]=useState<number[]>(()=>{
    try{
      return watchIds(localStorage.getItem(key));
    }catch{return []}
  });
  const targetKey=key+":targets";
  const [targets,update]=useState<Record<number,string>>(()=>{
    try{
      const raw=JSON.parse(localStorage.getItem(targetKey)||"{}");
      return Object.fromEntries(saved.filter(id=>positive(raw?.[id])).map(id=>[id,raw[id]]));
    }catch{return {}}
  });
  const [targetError,setTargetError]=useState(false);
  function changeTarget(id:number,value:string){
    const next={...targets,[id]:value};
    update(next);
    if(value && !positive(value))return;
    try{
      const valid:Record<number,string>=JSON.parse(localStorage.getItem(targetKey)||"{}");
      if(value) valid[id]=value; else delete valid[id];
      if(Object.keys(valid).length)localStorage.setItem(targetKey,JSON.stringify(valid));
      else localStorage.removeItem(targetKey);
      setTargetError(false);
      if(value)report("target");
    }catch{setTargetError(true)}
  }
  const hits=data.rows.filter(r=>saved.includes(r.id) && targetState(targets[r.id],r.points.at(-1))==="met");
  function toggle(id:number){
    if(saved.includes(id))changeTarget(id,"");
    const next=saved.includes(id)?saved.filter(n=>n!==id):[...saved,id];
    setSaved(next);
    try{localStorage.setItem(key,JSON.stringify(next));setError(false)}catch{setError(true)}
  }
  const subtotal=center?watchSubtotal(data.rows.filter(row=>saved.includes(row.id)),targets,Date.now()):null;
  const term=lookup(query);
  function findItem(value:string){
    search(value);
    const text=lookup(value);
    if(text.length>=2&&data.rows.some(r=>(!only||saved.includes(r.id))&&(r.name+" "+r.base).toLowerCase().includes(text)&&r.points.length))
      report("search");
  }
  const rows=data.rows.filter(r=>((!center && !only) || saved.includes(r.id)) && (r.name+" "+r.base).toLowerCase().includes(term))
    .sort((a,b)=>Number(saved.includes(b.id))-Number(saved.includes(a.id)) || a.name.localeCompare(b.name));
  return <>
    {!center && <>
    <Movers rows={data.rows} pick={name=>{search(name);setOnly(false);setOffer("");report("search")}}/>
    <div className="my-5 grid gap-4 md:grid-cols-[2fr_1fr]">
      <label>Unique name or base type<textarea rows={1} className={field} placeholder="Search or paste an English unique tooltip" value={query} onChange={e=>findItem(e.target.value)}/></label>
      <label>Seller’s price in Exalted Orbs<input type="number" min="0" step="any" className={field} placeholder="Optional" value={offer} onChange={e=>setOffer(e.target.value)}/></label>
    </div>
    {offer && compareOffer(offer,1)===null && <p role="alert">Enter a positive price.</p>}
    <div className="flex flex-wrap items-center justify-between gap-2 border-y border-zinc-700 py-3">
      <span role="status">{rows.length} of {data.rows.length} items · Exalted Orbs · UTC</span>
      <label className="cursor-pointer py-2"><input type="checkbox" checked={only} onChange={e=>setOnly(e.target.checked)}/> Watchlist only</label>
    </div>
    </>}
    {center && saved.length>rows.length && <p role="status">{saved.length-rows.length} saved items currently missing from this feed.</p>}
    {subtotal && saved.length>0 && <div role="status" className="my-3 rounded border border-cyan-900 bg-cyan-950/20 p-3 text-sm">
      <p className="font-bold text-cyan-100">Group estimate · one of each saved item</p>
      <p>Recent prices ({subtotal.priced}/{saved.length}) · {subtotal.priced?price.format(subtotal.cost)+" ex":"Unavailable"}</p>
      <p>Target prices ({subtotal.capped}/{saved.length}) · {subtotal.capped?subtotal.cap.toLocaleString("en-US",{maximumFractionDigits:4})+" ex":"No targets set"}</p>
      <p className="text-zinc-400">Separate subtotals. Recent prices exclude missing quotes and those over 48 hours old. Targets include only valid entries for listed items.</p>
    </div>}
    {!!hits.length && <p role="status" className="my-3 break-words text-emerald-300">At or below target in this group · {hits.map(r=>r.name).join(", ")}</p>}
    {center && hits.length>0 && <details className="mb-4 rounded border border-emerald-200/30 px-3">
      <summary className="cursor-pointer py-3 text-emerald-200">Shopping list · {hits.length} at or below target</summary>
      <p className="text-sm text-zinc-300">One of each matching item in this group. Select the text to copy it. Check current listings and rolls before buying.</p>
      <textarea readOnly aria-label="Shopping list for this group" rows={Math.min(8,hits.length+3)} className={field+" mb-3 text-sm"} onFocus={e=>e.currentTarget.select()} value={shoppingNote(hits,targets,data.league,Date.now())}/>
    </details>}
    {inventory.error && <p role="alert">{inventory.error}</p>}
    {targetError && <p role="alert">Target changes could not be saved in this browser.</p>}
    {error && <p role="alert">Browser storage is blocked. Changes last only in this view.</p>}
    {center && !saved.length && <p>No saved items left in this group.</p>}
    {!center && !rows.length && <p className="py-6">No matches. Check the item group or <button className="underline" onClick={()=>{search("");setOnly(false)}}>clear filters</button>.</p>}
    <div className="max-h-[65vh] overflow-y-auto" tabIndex={0} aria-label="Price results">
    {rows.map(row=>{
      const latest=row.points.at(-1), first=row.points[0];
      const difference=compareOffer(offer,latest?.price);
      const watched=saved.includes(row.id);
      const target=targets[row.id]||"";
      const status=targetState(target,latest);
      return <article key={row.id} className="grid items-center gap-3 border-b border-zinc-800 py-5 pr-3 sm:grid-cols-[1fr_1fr_auto]">
        <div><h2 className="font-bold text-amber-100">{row.name}</h2><p className="text-sm text-zinc-400">{row.base}</p></div>
        <div className="text-sm">
          {latest ? <>
            <strong className="text-lg">{price.format(latest.price)} ex</strong> · {date(latest.time)}
            {Date.now()-latest.time>48*3600000 && <span className="block text-amber-300">Over 48 hours old</span>}
            {difference!==null && <p className="text-cyan-200">Offer {Math.abs(difference).toFixed(1)}% {difference<0?"below":difference>0?"above":"from"} reference</p>}
            <details><summary className="cursor-pointer py-2 text-zinc-300">{row.points.length>1 ? ((latest.price/first.price-1)*100).toFixed(1)+"% since "+date(first.time) : "One observation"} · History</summary>
              <History row={row}/>
            </details>
          </> : "No dated price"}
        </div>
        <button className={button} aria-pressed={watched} aria-label={(watched?"Unwatch ":"Watch ")+row.name} onClick={()=>toggle(row.id)}>{watched?"★ Saved":"☆ Watch"}</button>
        {watched && <div className="flex flex-wrap items-center gap-3 text-sm sm:col-span-3">
          <GearEditor store={inventory} id={row.id} name={row.name}/>
          <label>Target in ex<input aria-label={"Target in ex for "+row.name} className={field+" max-w-48"} inputMode="decimal" maxLength={14} placeholder="Optional" value={target} onChange={e=>changeTarget(row.id,e.target.value)}/></label>
          {target && <span role="status" className={status==="met"?"text-emerald-300":"text-amber-100"}>
            {status==="met"?"At or below target":status==="above"?"Above target":status==="review"?"Missing or old price. Check again later.":"Enter a positive target with up to 9 digits and 4 decimals. Invalid values are not saved."}
          </span>}
          {target && <button className="min-h-11 underline" onClick={()=>changeTarget(row.id,"")}>Clear target</button>}
        </div>}
      </article>
    })}</div>
  </>
}
