"use client";
import {useEffect,useState} from "react";
import {libraryKey,legacyKey} from "@/lib/characterKeys";
import {homeProgress} from "@/lib/homeProgress";
import {readShelf,shelfKey} from "@/lib/weaponShelf";
import {readGear} from "@/lib/marketGear";
import {watchIds} from "@/lib/marketTrends";
import {analyze} from "@/lib/rareAdvisor";
import {dayNow,ledgerKey,readSales,rolls,type Sale} from "@/lib/rareSales";
import {changeGear,eligible,readHub,hubKey,resumeKey,statuses,type Stage,type Tracked} from "@/lib/gearHub";
import {RareSales} from "./RareSales";
import {Portfolio} from "./Portfolio";
import {GearAccount} from "./GearAccount";

const button="rounded-lg border border-zinc-600 px-3 py-2 hover:border-amber-200";
const card="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4";
function overview(){
  let planner="Open planner",weapons="Open comparisons",market="Open market";
  try{
    const c=homeProgress(localStorage.getItem(libraryKey),localStorage.getItem(legacyKey));
    if(c)planner=c.name+" · "+c.loadouts+" loadouts · "+c.due+" quotes due";
  }catch{/* 各来源独立读取 */}
  try{
    const s=readShelf(localStorage.getItem(shelfKey));
    weapons=s.favorites.length+" saved · "+s.history.length+" comparisons";
  }catch{weapons="Check saved weapons"}
  try{
    let qty=0,watch=0;
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);
      if(k?.startsWith("poe2-market-gear-v1:["))qty+=readGear(localStorage.getItem(k)).reduce((n,r)=>n+r.qty,0);
      if(k?.startsWith("poe2-market-v1:[")&&k.endsWith("]"))watch+=watchIds(localStorage.getItem(k)).length;
    }
    market=qty+" owned · "+watch+" watched across leagues";
  }catch{market="Check saved market data"}
  return [["Character","support-gems",planner],["Weapons","weapon-dps",weapons],["Uniques","market",market]];
}
export function GearHub(){
  const [list,setList]=useState<Tracked[]>([]),[sales,setSales]=useState<Sale[]>([]);
  const [links,setLinks]=useState<string[][]>([]),[selected,select]=useState("");
  const [query,search]=useState(""),[stage,filter]=useState("All"),[error,warn]=useState("");
  const [note,notify]=useState("");
  function refresh(){
    setLinks(overview());
    try{
      const gear=readHub(localStorage.getItem(hubKey)),ledger=readSales(localStorage.getItem(ledgerKey));
      setList(gear);setSales(ledger);warn("");
    }catch{setList([]);setSales([]);warn("Cannot read saved gear or sales. Check browser storage before editing.")}
  }
  useEffect(()=>{
    refresh();
    const events=["pageshow","storage","rare-ledger-change","focus"];
    events.forEach(e=>window.addEventListener(e,refresh));
    return ()=>events.forEach(e=>window.removeEventListener(e,refresh));
  },[]);
  const sold=new Map(sales.filter(s=>s.gearId).map(s=>[s.gearId,s]));
  const active=list.find(g=>g.id===selected&&!sold.has(g.id));
  const rows=list.map(g=>({g,sale:sold.get(g.id),item:analyze(g.text),status:sold.has(g.id)?"Sold":g.stage}));
  const visible=rows.filter(r=>(stage==="All"||stage===r.status)&&
    [r.g.league,r.item.name,r.item.base,r.item.slot].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  function openSale(id:string){
    select(id);notify("");window.rareEvent?.("rare_gear_resumed");
    requestAnimationFrame(()=>document.getElementById("sales")?.scrollIntoView());
  }
  function stillListed(g:Tracked){
    changeGear(localStorage,prior=>{
      if(!prior.some(r=>r.id===g.id&&r.stage==="Listed"&&r.since===g.since)||
        readSales(localStorage.getItem(ledgerKey)).some(s=>s.gearId===g.id))throw Error();
      return prior.map(r=>r.id===g.id?{...r,checked:dayNow()}:r);
    });
    refresh();
  }
  function update(g:Tracked,next?:Stage){
    if(!next&&!confirm("Remove "+analyze(g.text).name+" from My gear? Sales and reports will stay."))return;
    try{
      changeGear(localStorage,prior=>{
        if(!prior.some(r=>r.id===g.id&&r.stage===g.stage))throw Error();
        return next?prior.map(r=>r.id===g.id?{...r,stage:next,since:dayNow(),checked:undefined}:r):prior.filter(r=>r.id!==g.id);
      });
      if(next==="Listed")window.rareEvent?.("rare_gear_listed");
      refresh();notify(next?"Updated on this device.":"Removed from My gear.");
    }catch{refresh();notify("Could not update this item. Check storage or changes in another tab.")}
  }
  return <div className="space-y-5 text-sm text-zinc-300 [overflow-wrap:anywhere]">
    <nav className="grid gap-2 sm:grid-cols-3">{links.map(([title,path,detail])=>
      <a key={path} className={card+" hover:border-cyan-300"} href={"/tools/"+path}>
        <strong className="mb-1 block text-base text-cyan-200">{title} ↗</strong>{detail}</a>)}</nav>
    <GearAccount refresh={()=>{notify("");refresh()}}/>
    <Portfolio sales={sales} gear={list} stillListed={stillListed} openSale={openSale}/>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-bold text-white">Saved rares · {list.length}/100</h2>
      <a href="#ledger" className="text-cyan-200 underline">Sales ledger ({sales.length}) · {sales.filter(s=>eligible(s)).length} ready to share ↓</a>
    </div>
    {error&&<p role="alert">{error}</p>}
    {list.length>0?<div className="flex flex-wrap gap-2">
      {["All",...statuses,"Sold"].map(s=><button key={s} aria-pressed={stage===s} className={button+" aria-pressed:bg-amber-200 aria-pressed:text-black"} onClick={()=>filter(s)}>
        {s} {s==="All"?rows.length:rows.filter(r=>r.status===s).length}</button>)}
      <input className="min-w-0 grow rounded-lg border border-zinc-600 bg-black p-2 text-base" placeholder="Item, class or league" aria-label="Search saved gear" value={query} onChange={e=>search(e.target.value)}/>
    </div>:!error&&<p className={card}>Paste a rare in the <a href="/tools/rare-gear" className="text-amber-200 underline">analyzer</a>, enter your league and choose Save to My gear. Saved items stay here until removed.</p>}
    {!!list.length&&!visible.length&&<p>No matching gear.</p>}
    <p role="status" className="text-cyan-200">{note}</p>
    {visible.map(({g,item,sale})=><article key={g.id} className={card+" flex flex-wrap items-center justify-between gap-3"}>
      <div className="min-w-0 flex-1 basis-64">
        <p className="text-xs text-zinc-400">{g.league} · {sale?"Sold "+sale.day:g.stage+" since "+g.since} UTC</p>
        <h3 className="my-1 text-lg font-bold text-white">{item.name} · {item.base}</h3>
        <details><summary className="cursor-pointer text-amber-200">{rolls(item)||"View modifiers"}</summary>
          <pre className="mt-2 whitespace-pre-wrap font-mono text-xs">{g.text}</pre></details>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {sale?<a href="#ledger" className="font-bold text-emerald-200">{sale.amount} {sale.unit} · {sale.shared?"Shared":"View sale"} ↓</a>:<>
          <select className={button+" bg-black"} aria-label={"Status of "+item.name} value={g.stage} onChange={e=>update(g,e.target.value as Stage)}>
            {statuses.map(s=><option key={s}>{s}</option>)}</select>
          <button className={button} onClick={()=>{
            try{
              sessionStorage.setItem(resumeKey,g.id);
              window.rareEvent?.("rare_gear_resumed");
              location.assign("/tools/rare-gear#resume");
            }catch{notify("Cannot reopen saved gear. Check browser storage.")}
          }}>Compare again</button>
          <button className={button+" text-cyan-200"} onClick={()=>openSale(g.id)}>Price / record sale</button></>}
        <button className={button} onClick={()=>update(g)}>Remove</button>
      </div>
    </article>)}
    {selected&&sold.has(selected)&&<p role="status" className="text-emerald-200">{sold.get(selected)?.name} sold · saved in your ledger. Sharing is optional.</p>}
    {active&&<button className={button} onClick={()=>select("")}>Close {analyze(active.text).name}</button>}
    <RareSales hub tracked={active} texts={active?[active.text]:[]} items={active?[analyze(active.text)]:[]}/>
  </div>
}
