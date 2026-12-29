"use client";

import { WeaponFocus } from "./WeaponFocus";
import { useQuoteClock } from "./useQuoteClock";
import { WeaponQuoteDate, WeaponShelf } from "./WeaponShelf";
import { emptyPrice, type Shelf, type Comparison, type Price } from "@/lib/weaponShelf";
import { useEffect, useRef, useState } from "react";
import { blankWeapon, parseWeapon, weaponDps, type Weapon } from "@/lib/weaponDps";

const fields:[keyof Weapon,string,string][]=[
  ["aps","Attacks per second","1.50"],
  ["physical","Physical","80-120"],
  ["elemental","Elemental","8-16, 1-35"],
  ["chaos","Chaos","5-11"]
];
const series=[
  ["physical","Physical","bg-amber-200"],
  ["elemental","Elemental","bg-cyan-300"],
  ["chaos","Chaos","bg-violet-300"]
] as const;
const example=[
  {...blankWeapon,aps:"1.50",physical:"80-120",elemental:"8-16, 1-35"},
  {...blankWeapon,aps:"1.40",physical:"115-165",chaos:"5-11"}
];
const format=(n:number)=>n.toLocaleString("en-US",{maximumFractionDigits:4});
const action="min-h-11 rounded-md border border-white/20 px-3 font-semibold hover:border-amber-200";
const input="min-h-11 w-full min-w-0 rounded-md border border-white/20 bg-black/60 px-3 text-base tabular-nums placeholder:text-zinc-500 focus:border-amber-200";

function PasteStats({apply,label}:{apply:(weapon:Weapon)=>void;label:string}) {
  const [raw,setRaw]=useState("");
  const [error,setError]=useState("");
  const box=useRef<HTMLDetailsElement>(null);
  return <details ref={box} className="my-3 rounded-md border border-white/15 bg-black/20 px-3">
    <summary className="cursor-pointer py-3 font-bold text-cyan-200">Paste {label} tooltip</summary>
    <textarea aria-label={label+" tooltip"} className={input+" py-2"} rows={4} value={raw} maxLength={16001}
      placeholder="Paste a copied weapon here" onChange={e=>{setRaw(e.target.value);setError("");}}/>
    {error && <p role="alert" className="py-2 text-amber-200">{error}</p>}
    <button disabled={!raw.trim()} className={action+" my-2 disabled:opacity-40"} onClick={()=>{
      try {
        const item=parseWeapon(raw);
        apply(item);
        setRaw("");setError("");
        if(box.current)box.current.open=false;
      } catch(e){setError((e as Error).message);}
    }}>Replace {label} stats</button>
  </details>;
}

export function WeaponDps() {
  const [price,setPrice]=useState(emptyPrice);
  const [items,setItems]=useState([blankWeapon,blankWeapon]);
  const [session,setSession]=useState(0);
  const [demo,setDemo]=useState(false);
  const [shelf,setShelf]=useState<Shelf>({favorites:[],history:[]});
  const latest=shelf.history[0];
  const now=useQuoteClock();
  const panel=useRef<HTMLElement>(null);
  const guideCompare=useRef<(()=>void)|undefined>(undefined);
  useEffect(()=>{guideCompare.current??=window.claimWeaponGuide?.();},[]);
  const seen=useRef(new Set<string>());
  const results=items.map(weaponDps);
  const [a,b]=results;
  const scale=Math.max(a?.total??0,b?.total??0);
  function change(i:number,item:Weapon) {
    const next=items.map((old,j)=>i===j?item:old);
    setItems(next);
    setPrice(p=>({unit:p.unit,amount:""}));
    if(demo || !window.gtag) return;
    const count=next.filter(n=>weaponDps(n)?.total).length;
    const event=count===2?"weapon_dps_compare":"weapon_dps_calculate";
    if(count && !seen.current.has(event)){
      seen.current.add(event);
      window.gtag("event",event,{tool:"weapon_dps"});
      if(count===2)guideCompare.current?.();
    }
  }
  function reset(sample:boolean) {
    setPrice(emptyPrice);
    setItems(sample?example:[blankWeapon,blankWeapon]);
    setSession(s=>s+1); setDemo(sample); seen.current.clear();
  }
  function restore(saved:Weapon[],cost:Price){
    setItems(saved);setPrice(cost);setDemo(false);setSession(s=>s+1);
  }
  const jumpToResult=useRef(false);
  function resume(entry:Comparison){
    const draft=Array.from(panel.current?.querySelectorAll("textarea, form input")??[])
      .some(field=>(field as HTMLInputElement).value.trim());
    if((draft || items.some(w=>Object.values(w).some(Boolean))) &&
      !confirm("Replace both weapons, pasted text, unsaved target name and current cost with this saved comparison?"))return false;
    jumpToResult.current=true;
    restore([entry.a,entry.b],entry.price);
    window.gtag?.("event","weapon_comparison_restore",{tool:"weapon_dps"});
    return true;
  }
  useEffect(()=>{
    if(!jumpToResult.current)return;
    jumpToResult.current=false;
    const result=panel.current?.querySelector<HTMLElement>("#weapon-result");
    result?.focus({preventScroll:true});
    result?.scrollIntoView({block:"start"});
  },[session]);
  return <section ref={panel} className="mt-6 text-sm">
    {latest && !items.some(w=>Object.values(w).some(Boolean)) && <aside className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-200/30 bg-cyan-950/30 p-4">
      <div className="min-w-0 break-words">
        <p className="text-xs text-cyan-100">Last saved on this device · {new Date(latest.time).toLocaleString()}</p>
        <p className="mt-1 font-bold tabular-nums">{format(weaponDps(latest.a)!.total!)} → {format(weaponDps(latest.b)!.total!)} DPS</p>
        <p className="text-zinc-300">{latest.price.amount?"Saved cost · "+latest.price.amount+" "+latest.price.unit:"No saved price"}</p>
        <WeaponQuoteDate price={latest.price} now={now}/>
      </div>
      <button className={action+" bg-cyan-200 font-bold text-zinc-950"} onClick={()=>resume(latest)}>Resume comparison</button>
    </aside>}
    <div className="flex flex-wrap items-center justify-between gap-2 border-y border-white/15 py-3">
      <span className="font-bold text-amber-100">{demo?"Sample weapons · Reset before entering your own":"Weapon comparison"}</span>
      <div className="flex gap-2">
        <button className={action} onClick={()=>{
          if(!results.some(Boolean)||confirm("Replace both weapons with sample values?"))reset(true);
        }}>Try example</button>
        <button className={action} onClick={()=>reset(false)}>Reset both</button>
      </div>
    </div>
    <div className="grid gap-4 py-4 md:grid-cols-2">
      {items.map((item,i)=>{
        const label=i?"Weapon B":"Weapon A", r=results[i];
        return <section key={i} className="min-w-0 rounded-xl border border-white/15 bg-zinc-900/75 p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            <h2 className="text-lg font-bold">{label}<span className="block text-xs font-normal text-zinc-300">{i?"Potential upgrade":"Current weapon"}</span></h2>
            <strong className="text-2xl tabular-nums text-amber-100">{r?.total?format(r.total):"—"} <span className="text-xs">DPS</span></strong>
          </div>
          <PasteStats key={session} label={label} apply={w=>change(i,w)}/>
          <div className="grid gap-2">
            {fields.map(([k,title,hint])=><label key={k} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-2 text-zinc-200">
              {title}<input aria-label={label+" "+title} className={input} inputMode={k==="aps"?"decimal":"text"}
                autoComplete="off" maxLength={55} placeholder={hint} value={item[k]}
                onChange={e=>change(i,{...item,[k]:e.target.value})}/>
            </label>)}
          </div>
          <p role="status" className={"mt-3 min-h-6 "+(r?.error?"text-amber-200":"text-zinc-300")}>
            {r?.error??(r?.total?"Average hit · "+format(r.avg):"Enter speed and at least one range.")}
          </p>
          <div className="my-3 flex h-2 overflow-hidden rounded-full bg-black" aria-hidden="true">
            {r?.total && series.map(([k,,color])=><div key={k} className={color} style={{width:100*r[k]/scale+"%"}}/>)}
          </div>
          <div className="grid grid-cols-3 gap-1">
            {series.map(([k,title,color])=><div key={k} className="min-w-0">
              <span className="text-xs text-zinc-300"><span className={"mr-1 inline-block size-2 rounded-full "+color}/>{title}</span>
              <div className="mt-1 break-all font-bold tabular-nums">{r?.total?format(r[k]):"—"}</div>
            </div>)}
          </div>
        </section>;
      })}
    </div>
    <div id="weapon-result" tabIndex={-1} role="status" className="scroll-mt-40 rounded-xl border border-cyan-200/30 bg-cyan-950/30 p-5">
      {a?.total && b?.total ? <>
        <h2 className="text-lg font-black text-cyan-100">{a.total===b.total?"Equal weapon DPS":
          "Weapon B has "+format(Math.abs(b.total-a.total))+(b.total>a.total?" more":" less")+" DPS than A"}</h2>
        <p className="mt-1">Change from A · {b.total>a.total?"+":""}{format((b.total-a.total)/a.total*100)}%</p>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 tabular-nums">
          {series.map(([k,title])=><span key={k}>{title} {b[k]>a[k]?"+":""}{format(b[k]-a[k])}</span>)}
        </div>
      </> : <p>Complete both weapons to compare total DPS and see which damage types change.</p>}
    </div>
    <WeaponFocus a={a} b={b} />
    <WeaponShelf now={now} demo={demo} items={items} price={price} setPrice={setPrice} restore={restore}
      shelf={shelf} setShelf={setShelf} resume={resume}/>
  </section>;
}
