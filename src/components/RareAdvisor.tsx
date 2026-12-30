"use client";
import {useEffect,useRef,useState} from "react";
import {profiles,type Profile} from "./RareGuideLink";
import {RareSales} from "./RareSales";
import {RareHistory} from "./RareHistory";
import {Craft,Stash,TierLines} from "./GearLab";
import {upgradeSet} from "@/lib/gearLab";
import {hubKey,readHub,resumeKey,type Tracked} from "@/lib/gearHub";
import {affixText} from "@/lib/rareAffixes";
import {keys,labels,format,review,recommend,keepVerdict,type Key,type Input} from "@/lib/rareAdvisor";

const blank:Input={candidate:"",current:"",cost:""};
const example=(name:string,life:number,fire:number)=>[
  "Item Class: Rings","Rarity: Rare",name,"Ruby Ring","--------","Item Level: 72","--------",
  "+"+life+" to maximum Life","+"+fire+"% to Fire Resistance","+12 to Strength"
].join("\n");
const samples=[{candidate:example("Ember Coil",95,32),current:example("Quiet Coil",50,30),cost:"18"},
  {candidate:example("Ash Band",110,15),current:example("Quiet Coil",50,30),cost:"12"}];
const field="mt-2 block w-full rounded-lg border border-zinc-600 bg-black/50 p-3 text-base text-white focus:border-amber-300";
const button="rounded-lg border border-zinc-600 px-4 py-3 text-sm font-bold hover:border-amber-300";
function inspect(row:Input,focus:Key,budget:string){
  if(!row.candidate.trim()) return {};
  try{return {result:review(row,focus,budget)}}
  catch(e){return {error:e instanceof Error?e.message:"Check the item text."}}
}

export function RareAdvisor(){
  const [rows,setRows]=useState<Input[]>([blank]);
  const [resume,setResume]=useState<Tracked>();
  const [resumeError,setResumeError]=useState("");
  const [budget,setBudget]=useState("");
  const [minimum,setMinimum]=useState("");
  const [focus,setFocus]=useState<Key>("Life");
  const [profile,setProfile]=useState<Profile|null>(null);
  const sent=useRef(new Set<string>());
  useEffect(()=>{
    function preset(){
      const key=location.hash.slice(7);
      if(!location.hash.startsWith("#check-")||!Object.hasOwn(profiles,key)){setProfile(null);return}
      const id=key as Profile;
      setProfile(id);setFocus(profiles[id].focus);setMinimum("");
    }
    function open(){
      if(!window.rareEvent||sent.current.has("open")||document.hidden)return;
      sent.current.add("open");window.rareEvent("rare_tool_open");
      try{
        const key="poe2-rare-visit-v1",today=new Date().toISOString().slice(0,10);
        const last=localStorage.getItem(key);
        if(last&&/^\d{4}-\d{2}-\d{2}$/.test(last)&&last<today)window.rareEvent("rare_return_visit");
        localStorage.setItem(key,today);
      }catch{/* 禁用存储时仅统计本次打开 */}
    }
    if(location.hash==="#resume"&&!sent.current.has("resume")){
      sent.current.add("resume");
      try{
        const id=sessionStorage.getItem(resumeKey);
        sessionStorage.removeItem(resumeKey);
        const saved=readHub(localStorage.getItem(hubKey)).find(r=>r.id===id);
        if(!saved)throw Error();
        setResume(saved);setRows([{...blank,candidate:saved.text}]);
      }catch{setResumeError("Reopen the saved item from My gear.")}
    }
    preset();open();
    window.addEventListener("hashchange",preset);
    window.addEventListener("rare-analytics-ready",open);
    document.addEventListener("visibilitychange",open);
    return ()=>{
      window.removeEventListener("hashchange",preset);
      window.removeEventListener("rare-analytics-ready",open);
      document.removeEventListener("visibilitychange",open);
    };
  },[]);
  const checks=rows.map(row=>inspect(row,focus,budget));
  const actual=checks.filter((c,i)=>c.result?.item.counted.length&&!samples.some(s=>s.candidate===rows[i].candidate));
  const analyzed=actual.length>0;
  const tooltips=rows.flatMap((row,i)=>checks[i].result&&!samples.some(s=>s.candidate===row.candidate)?
    [row.candidate,row.current].map(t=>t.trim()).filter(t=>t&&!samples.some(s=>s.current===t||s.candidate===t)):[]);
  const compared=actual.some(c=>!!c.result?.comparison?.current.counted.length);
  useEffect(()=>{
    if(!window.rareEvent||!analyzed)return;
    const timer=window.setTimeout(()=>{
      if(!window.rareEvent||document.hidden||!sent.current.has("open"))return;
      for(const name of ["rare_item_analyzed","rare_upgrade_compared"] as const){
        if(sent.current.has(name)||(name==="rare_upgrade_compared"&&!compared))continue;
        sent.current.add(name);window.rareEvent(name);
      }
    },500);
    return ()=>window.clearTimeout(timer);
  },[analyzed,compared]);
  const best=recommend(checks.flatMap(c=>c.result?[c.result]:[]));
  const plan=upgradeSet(rows,focus,budget);
  const update=(i:number,patch:Partial<Input>)=>setRows(rows.map((row,j)=>i===j?{...row,...patch}:row));
  return <div className="my-6 space-y-5 text-sm text-zinc-300">
    {resumeError&&<p role="alert">{resumeError}</p>}
    {resume&&rows[0].candidate===resume.text&&<p className="text-amber-200">Reopened from My gear · {resume.league}. Paste your equipped item to compare.</p>}
    <Stash focus={focus} minimum={minimum} load={texts=>{
      if(rows.some(r=>r.candidate||r.current||r.cost)&&!confirm("Replace the current comparison rows?"))return;
      setResume(undefined);setRows(texts.map(candidate=>({...blank,candidate})));
      requestAnimationFrame(()=>document.getElementById("swaps")?.scrollIntoView());
    }}/>
    <Craft/>
    <RareHistory source={tooltips.length?JSON.stringify(tooltips):""} restore={(text,current)=>{
      const k=current?"current":"candidate";
      if(rows[0][k]&&rows[0][k]!==text&&!confirm("Replace the "+(current?"equipped":"new")+" item in comparison #1?"))return;
      update(0,current?{current:text}:{candidate:text,cost:""});
    }}/>
    {profile&&<p className="rounded-lg border-l-2 border-cyan-300 bg-cyan-200/5 px-4 py-3 text-cyan-100">
      <strong>{profiles[profile].cta}</strong> · {profiles[profile].hint}
    </p>}
    <div className="grid gap-4 rounded-xl border border-zinc-700 bg-zinc-900 p-5 sm:grid-cols-3">
      <label>Upgrade priority<select className={field} value={focus} onChange={e=>{setFocus(e.target.value as Key);setMinimum("")}}>
        {keys.map(k=><option key={k} value={k}>{labels[k]}</option>)}</select></label>
      <label>Budget for swaps (ex)<input className={field} inputMode="decimal" placeholder="e.g. 30" value={budget} onChange={e=>setBudget(e.target.value)}/></label>
      <label>Keep minimum · {labels[focus]}<input className={field} inputMode="decimal" placeholder="Optional item roll" value={minimum} onChange={e=>setMinimum(e.target.value)}/></label>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
        <p className="mr-auto max-w-md">The minimum applies to the new item alone. It does not change the budget ranking. A low priority never means safe to discard.</p>
        {rows.every(r=>!r.candidate&&!r.current&&!r.cost)&&!budget&&!minimum&&<button className={button} onClick={()=>{setRows(samples);setBudget("30");setFocus("Life")}}>Try sample</button>}
        <button className={button} onClick={()=>{setRows([blank]);setBudget("");setMinimum("");setFocus("Life")}}>Reset all</button>
      </div>
    </div>
    <section className="rounded-xl border border-amber-300/30 bg-amber-300/5 p-5" aria-live="polite">
      <h2 id="swaps" className="scroll-mt-24 text-xs font-bold uppercase tracking-widest text-amber-200">Next upgrade</h2>
      <p className="my-2 break-words text-xl font-bold text-white">{best?.comparison?
        "#"+(checks.findIndex(c=>c.result===best)+1)+" · "+best.item.name+" · "+format(focus,best.comparison.gain)+" "+labels[focus]+" for "+best.comparison.price+" ex":
        checks.some(c=>c.result?.comparison)?"No clear upgrade yet. Check losses, prices and budget.":"Paste a drop to start. Add your equipped rare and price to compare."}</p>
      <p>Largest gain in your priority within budget, then lowest price. Any loss in tracked stats excludes a swap. Check unscored lines and requirements before buying.</p>
      {plan&&<div className="mt-3 break-words border-t border-amber-200/30 pt-3">
        <strong className="text-cyan-200">Best set · {format(focus,plan.gain)} {labels[focus]} · {plan.cost/100} ex</strong>
        {plan.picks.map(p=><p key={p.i}>#{p.i+1} · {p.name} · {format(focus,p.gain)} for {p.cost/100} ex</p>)}
        <p>Remaining budget {((Math.round(+budget*100)-plan.cost)/100)} ex. One swap per item class. Check slot conflicts, caps and untracked mods manually.</p>
      </div>}
    </section>
    {rows.map((row,i)=>{
      const {result,error}=checks[i],item=result?.item,cmp=result?.comparison;
      const verdict=result&&keepVerdict(result,focus,minimum);
      return <section key={i} className="rounded-xl border border-zinc-700 bg-zinc-900/60 p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold text-white">Candidate #{i+1}</h2>
          {rows.length>1&&<button className={button} onClick={()=>setRows(rows.filter((_,j)=>j!==i))}>Remove #{i+1}</button>}</div>
        <div className="grid gap-4 md:grid-cols-2">
          <label>New rare<textarea spellCheck={false} className={field+" font-mono"} rows={5} placeholder={"Item Class: Rings\nRarity: Rare\n…"} value={row.candidate} onChange={e=>update(i,{candidate:e.target.value})}/></label>
          <label>Equipped rare · optional<textarea spellCheck={false} className={field+" font-mono"} rows={5} placeholder="Same item class" value={row.current} onChange={e=>update(i,{current:e.target.value})}/></label>
        </div>
        <label className="mt-3 block max-w-xs">Asking price (ex)<input inputMode="decimal" placeholder="0 for a drop" className={field} value={row.cost} onChange={e=>update(i,{cost:e.target.value})}/></label>
        {error&&<p role="alert" className="mt-4 text-rose-300">{error}</p>}
        {item&&<div className="mt-5 space-y-3 break-words border-t border-zinc-700 pt-4">
          <h3 className="text-xl font-bold text-amber-200">{item.name} · {item.base}</h3>
          <TierLines text={row.candidate}/>
          {item.itemLevel&&<p>Item level {item.itemLevel} · modifier tiers not inferred</p>}
          {item.special.length>0&&<div className="rounded-lg border border-amber-300/20 bg-amber-200/5 p-3">
            <h4 className="font-bold text-amber-100">Rolls to price-check</h4>
            <ul className="mt-2 grid gap-1 sm:grid-cols-2">{item.special.map(a=><li key={a.name}>{affixText(a)}</li>)}</ul>
          </div>}
          <div className="flex flex-wrap gap-2">{keys.filter(k=>item.values[k]).map(k=><span key={k} className="rounded bg-zinc-800 px-3 py-2">{labels[k]} {format(k,item.values[k])}</span>)}</div>
          {verdict&&<div className="space-y-2 rounded-lg border border-cyan-200/25 bg-cyan-200/5 p-4" aria-live="polite">
            <h4 className="text-lg font-bold text-cyan-200">{verdict.title}</h4>
            <p>{verdict.reason}</p>
            {!!(item.other.length||cmp?.current.other.length)&&<p className="text-amber-200">Check unscored lines below before acting.</p>}
          </div>}
          {item.signals.map(s=><p key={s}>{s}</p>)}
          <p>Compare {item.base} listings in your league with similar {item.positive.map(k=>labels[k]).join(", ")||"modifiers"}. No sale price inferred.</p>
          <details><summary className="cursor-pointer py-2">Counted lines ({item.counted.length})</summary>{item.counted.map((l,j)=><p key={j}>{l}</p>)}</details>
          {[item,...(cmp?[cmp.current]:[])].map((it,j)=><details key={j}><summary className="cursor-pointer py-2">{j?"Equipped":"New"} · outside the model ({it.other.length})</summary>{it.other.map((l,n)=><p key={n}>{l}</p>)}</details>)}
          {cmp&&<div className="rounded-lg bg-black/40 p-4"><h4 className="font-bold text-white">{cmp.status} · replacing {cmp.current.name}</h4>
            {cmp.changes.map(({k,n})=><p className={n<0?"text-rose-300":"text-emerald-300"} key={k}>{labels[k]} {format(k,n)}</p>)}
            {cmp.specialChanges.map(c=><p key={c.name} className={c.delta<0?"text-rose-300":"text-emerald-300"}>{c.text}</p>)}
            {!cmp.changes.length&&!cmp.specialChanges.length&&<p>No tracked changes.</p>}</div>}
        </div>}
      </section>
    })}
    {rows.length<5&&<button className={button} onClick={()=>setRows([...rows,blank])}>+ Compare another swap</button>}
    <RareSales resume={resume} texts={rows.map(r=>r.candidate)} items={checks.map((c,i)=>samples.some(s=>[s.candidate,s.current].includes(rows[i].candidate.trim().replace(/\r\n/g,"\n")))?undefined:c.result?.item)}/>
  </div>
}
