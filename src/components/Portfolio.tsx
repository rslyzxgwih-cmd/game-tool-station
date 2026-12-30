"use client";
import {useEffect,useState} from "react";
import {portfolio,proceeds,savedMarkets,type Group} from "@/lib/portfolio";
import type {Quote,Snapshot} from "@/lib/market";
import type {Sale} from "@/lib/rareSales";
import {DailyBrief,type BriefProps} from "./DailyBrief";
import {BriefReminder} from "./BriefReminder";
import type {Report} from "@/lib/dailyBrief";

const field="max-w-full rounded-lg border border-zinc-600 bg-zinc-950 p-2 text-white";
const fmt=new Intl.NumberFormat("en-US",{maximumFractionDigits:4});
const money=(n:number|null,unit="ex")=>n===null?"—":fmt.format(n)+" "+unit;
const tone=(n:number|null)=>n&&n<0?"text-rose-200":n?"text-emerald-200":"text-white";
const empty:Group[]=[];
const interval=15*60*1000;

export function Portfolio(props:BriefProps){
  const {sales,gear}=props;
  const [saved,setSaved]=useState<ReturnType<typeof savedMarkets>>({markets:new Map(),incomplete:false});
  const [chosen,choose]=useState(""),[days,period]=useState(30);
  const [clock,tick]=useState(0);
  useEffect(()=>{
    function read(){
      try{setSaved(savedMarkets(localStorage))}catch{setSaved({markets:new Map(),incomplete:true})}
      tick(Date.now());
    }
    function changed(e:StorageEvent){if(!e.key||e.key.startsWith("poe2-market-"))read()}
    let opened=false;
    function visit(){
      if(opened||document.hidden||!window.rareEvent)return;
      opened=true;window.rareEvent("portfolio_open");
      try{
        const key="poe2-portfolio-visit-v1",last=localStorage.getItem(key),today=new Date().toISOString().slice(0,10);
        if(last&&/^\d{4}-\d\d-\d\d$/.test(last)&&last<today)window.rareEvent("portfolio_return");
        localStorage.setItem(key,today);
      }catch{/* 无存储时不判断跨日回访 */}
    }
    window.addEventListener("rare-analytics-ready",visit);visit();
    const timer=setInterval(()=>{if(!document.hidden)tick(Date.now())},60000);
    function resume(){if(!document.hidden){tick(Date.now());visit()}}
    read();window.addEventListener("storage",changed);window.addEventListener("pageshow",read);
    document.addEventListener("visibilitychange",resume);
    return ()=>{clearInterval(timer);window.removeEventListener("rare-analytics-ready",visit);window.removeEventListener("storage",changed);window.removeEventListener("pageshow",read);document.removeEventListener("visibilitychange",resume)};
  },[]);
  const leagues=Array.from(new Set([...saved.markets.keys(),...sales.map(s=>s.league),...gear.map(g=>g.league)]));
  const league=leagues.includes(chosen)?chosen:leagues[0];
  const income=league?proceeds(sales,league,days,clock||Date.now()):[];
  const groups=saved.markets.get(league)??empty;
  const brief=(report?:Report)=><DailyBrief key={league} {...props} league={league} now={clock||Date.now()} report={report}/>;
  return <section id="portfolio" className="scroll-mt-24 space-y-4 rounded-xl border border-zinc-700 bg-zinc-900/50 p-4">
    <div id="brief" className="flex scroll-mt-24 flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl font-bold text-white">Price alerts &amp; portfolio</h2>
      {league&&<select aria-label="Portfolio league" className={field} value={league} onChange={e=>choose(e.target.value)}>
        {leagues.map(l=><option key={l}>{l}</option>)}</select>}
    </div>
    {saved.incomplete&&<p role="alert">Some saved market data could not be read. Totals may be incomplete.</p>}
    {groups.length>0?<MarketSummary key={JSON.stringify([league,groups.map(g=>g.category)])} groups={groups} league={league} now={clock} brief={brief}/>:
      <>{league?brief():<><h3 className="text-lg font-bold text-amber-200">Start your daily gear brief</h3><BriefReminder/></>}
      <p>Watch a unique and set a buy target, record an owned item or <a className="text-cyan-200 underline" href="/tools/rare-gear">save a rare</a> to build your daily brief.</p></>}
    <a className="inline-block text-cyan-200 underline" href="/tools/market">Manage unique gear &amp; targets →</a>
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-700 pt-3">
      <h3 className="font-bold text-white">Rare sales · UTC</h3>
      <select aria-label="Sales period" className={field} value={days} onChange={e=>period(+e.target.value)}>
        <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="0">All time</option>
      </select>
    </div>
    {income.map(r=><div key={r.unit} className="grid gap-2 rounded-lg bg-black/40 p-3 sm:grid-cols-2">
      <p>Proceeds · {r.count} sales<strong className="block text-lg text-white">{money(r.total,r.unit)}</strong></p>
      <p>Realized profit · {r.known}/{r.count} with cost<strong className={"block text-lg "+tone(r.profit)}>{money(r.profit,r.unit)}</strong></p>
    </div>)}
    <p>{income.length?"Unknown costs are excluded from profit. ":"No recorded sales for this selection. "}
      <a className="text-cyan-200 underline" href="#ledger">Review sales &amp; costs ↓</a></p>
  </section>
}

function MarketSummary({groups,league,now,brief}:{groups:Group[];league:string;now:number;brief:(report?:Report)=>React.ReactNode}){
  const [attempt,retry]=useState(0);
  const [result,setResult]=useState<{at:number;data:Record<string,Quote[]|null>}>();
  const [loading,load]=useState(true);
  const categories=groups.map(g=>g.category).join(",");
  useEffect(()=>{
    const controller=new AbortController();
    load(true);
    Promise.all(categories.split(",").map(async category=>{
      try{
        const res=await fetch("/api/market?"+new URLSearchParams({league,category}),{signal:controller.signal});
        if(!res.ok)throw Error();
        const s:Snapshot=await res.json();
        if(s.league!==league||s.category!==category||!Array.isArray(s.rows))throw Error();
        return [category,s.rows] as const;
      }catch{return [category,null] as const}
    })).then(rows=>{
      if(!controller.signal.aborted){setResult({at:Date.now(),data:Object.fromEntries(rows)});load(false)}
    });
    return ()=>controller.abort();
  },[league,categories,attempt]);
  useEffect(()=>{
    if(result&&!loading&&now-result.at>=interval)retry(n=>n+1);
  },[now,loading,result]);
  if(!result)return <>{brief()}<p role="status">Checking saved targets…</p></>;
  const report=portfolio(groups,result.data,Math.max(now,result.at));
  const failed=Object.values(result.data).filter(r=>!r).length;
  return <>
    {brief(report)}
    <div id="targets" className="flex scroll-mt-24 flex-wrap items-center justify-between gap-2">
      <strong role="status" className="text-amber-200">{report.alerts.length} targets met · {report.targets-report.missing}/{report.targets} checked</strong>
      <button className={field} disabled={loading} onClick={()=>{retry(n=>n+1);window.rareEvent?.("portfolio_refresh")}}>{loading?"Checking…":"Refresh prices"}</button>
    </div>
    {!!failed&&<p role="alert">{failed} market groups unavailable. Totals exclude missing prices.</p>}
    {report.alerts.map((a,i)=><div key={i} className="rounded-lg border-l-2 border-amber-300 bg-amber-200/5 p-3">
      <strong className="text-amber-200">{a.side} · {a.name}</strong> · {money(a.price)} {a.side==="Buy"?"≤":"≥"} {money(a.target)} each · {new Date(a.time).toISOString().slice(0,10)} UTC
    </div>)}
    {!!report.waiting.length&&<details>
      <summary className="cursor-pointer text-cyan-200">Waiting for target or quote ({report.waiting.length})</summary>
      {report.waiting.map((a,i)=><p key={i} className="border-t border-zinc-800 py-2">
        {a.side} · {a.name} · Target {money(a.target)} each · {a.price===undefined?"No recent quote":
          money(a.price)+" · Needs "+money(Math.abs(a.price-a.target))+(a.side==="Buy"?" drop":" rise")+" · "+new Date(a.time!).toISOString().slice(0,10)+" UTC"}
      </p>)}
    </details>}
    <div className="grid gap-2 sm:grid-cols-3">
      <div className="rounded-lg bg-black/40 p-3">Unique value<strong className="block text-xl text-white">{money(report.value)}</strong>{report.priced}/{report.units} priced</div>
      <div className="rounded-lg bg-black/40 p-3">Unrealized gain<strong className={"block text-xl "+tone(report.difference)}>{money(report.difference)}</strong>{report.compared}/{report.units} priced with cost</div>
      <div className="rounded-lg bg-black/40 p-3">24h price change<strong className={"block text-xl "+tone(report.change)}>{money(report.change)}</strong>{report.paired}/{report.units} with both quotes</div>
    </div>
    {!!report.units&&<details><summary className="cursor-pointer text-cyan-200">Holdings by item</summary>
      {report.holdings.map(({item,estimate,gap,point,category})=><p className="border-t border-zinc-800 py-2" key={category+item.id}>
        {item.name} × {item.qty} · Value {money(estimate)} · Gain {money(gap)}
        {item.sell&&" · Sell at "+item.sell+" ex each"}{estimate!==null&&point&&" · "+new Date(point.time).toISOString().slice(0,10)+" UTC"}
      </p>)}</details>}
    <p className="text-xs leading-5 text-zinc-400">Checked {new Date(result.at).toISOString().slice(11,16)} UTC · POE2 Scout daily references, up to 48 hours old. In-page alerts refresh every 15 minutes while visible. No background notifications. Verify listings before trading.</p>
  </>
}
