"use client";
import {useState} from "react";
import {craft,compareRoutes,stash,tiers} from "@/lib/gearLab";
import {labels,type Key} from "@/lib/rareAdvisor";

const panel="my-4 space-y-3 rounded-xl border border-zinc-700 bg-zinc-900/70 p-4 text-sm text-zinc-300";
const field="mt-1 block w-full min-w-0 rounded-lg border border-zinc-600 bg-black/40 p-2 text-base text-white";
const title="cursor-pointer font-bold text-amber-200";
const fmt=(v:number)=>v.toLocaleString("en-US",{maximumFractionDigits:4});
const value=(s:string)=>/^\d{1,10}(\.\d{1,6})?$/.test(s)?Number(s):NaN;

export function TierLines({text}:{text:string}){
  const info=tiers(text);
  return <details><summary className={title}>Modifier tiers &amp; roll ranges ({info.length})</summary>
    <p>Only explicit Tier labels are read. Position shows the numeric roll within a printed range. Missing tiers stay unknown.</p>
    {info.map((r,i)=><p key={i} className="mt-2 border-l-2 border-cyan-300 pl-3">{r.line} · {r.tier?"T"+r.tier:"Tier unknown"}{r.position!==undefined&&" · "+r.position+"% of range"}</p>)}
  </details>
}
export function Craft(){
  const [values,set]=useState(["","","","10",""]);
  const [base,per,chance,cap,sale]=values.map(value);
  const r=craft(base,per,chance,cap,sale);
  return <details id="craft" className={panel}>
    <summary className={title}>Crafting cost &amp; break-even</summary>
    <p>Model repeatable, independent attempts on one base. Stop on success. Include reset costs per attempt. Assume zero resale value if all attempts fail. Supply your own odds.</p>
    <div className="grid gap-3 sm:grid-cols-3">{["Base cost (ex)","Cost per attempt (ex)","Chance per attempt (%)","Maximum attempts","Net sale on success (ex)"].map((name,i)=>
      <label key={name}>{name}<input className={field} inputMode="decimal" value={values[i]} onChange={e=>set(values.map((v,j)=>i===j?e.target.value:v))}/></label>)}</div>
    {r?<div role="status" className="space-y-1 text-cyan-200">
      <p>Success by cap · {fmt(r.success*100)}% · Expected attempts {fmt(r.expected)}</p>
      <p>Average spend {fmt(r.spend)} ex · Maximum spend {fmt(r.max)} ex</p>
      <p>Break-even sale {fmt(r.breakEven)} ex · Expected net {fmt(r.profit)} ex per project</p>
    </div>:<p>Enter costs ≥ 0, a positive sale amount, 1–10,000 attempts and a chance above 0 through 100%.</p>}
  </details>
}
export function Routes(){
  const [unit,setUnit]=useState("Exalted"),[amount,setAmount]=useState("");
  const [pairs,set]=useState(["","","","","",""]);
  const names=["Exalted","Divine","Chaos"],[b,c]=names.filter(n=>n!==unit);
  const [reverse,flip]=useState(false),to=reverse?c:b,via=reverse?b:c;
  const r=compareRoutes(value(amount),[0,2,4].map(i=>[value(pairs[i]),value(pairs[i+1])]));
  return <details id="routes" className={panel}>
    <summary className={title}>Compare currency exchange routes</summary>
    <p>Enter live offers manually as whole lots. Use net amounts after any orb fees. Check available volume and gold costs separately. Reference rates alone cannot establish a spread.</p>
    <div className="grid gap-3 sm:grid-cols-3">
      <label>From<select className={field} value={unit} onChange={e=>{setUnit(e.target.value);set(pairs.map(()=>""));setAmount("")}}>{names.map(n=><option key={n}>{n}</option>)}</select></label>
      <label>To<select className={field} value={to} onChange={()=>{flip(!reverse);set(pairs.map(()=>""))}}>{[b,c].map(n=><option key={n}>{n}</option>)}</select></label>
      <label>Starting quantity<input className={field} value={amount} inputMode="numeric" onChange={e=>setAmount(e.target.value)}/></label>
    </div>
    {[[unit,to],[unit,via],[via,to]].map(([from,dest],i)=><fieldset key={i} className="grid grid-cols-2 gap-2">
      <legend>{["Direct","Via · first exchange","Via · second exchange"][i]}</legend>
      {["Give "+from,"Receive "+dest].map((n,j)=><label key={j}>{n}<input className={field} aria-label={"Leg "+(i+1)+" "+n} inputMode="numeric" value={pairs[2*i+j]} onChange={e=>set(pairs.map((v,k)=>k===2*i+j?e.target.value:v))}/></label>)}
    </fieldset>)}
    {r?<div role="status" className="text-cyan-200">
      <p>Direct · {fmt(r.direct.out)} {to} · Left {r.direct.left} {unit}</p>
      <p>Via {via} · {fmt(r.second.out)} {to} · Left {r.first.left} {unit} and {r.second.left} {via}</p>
      <p>Via minus direct · {fmt(r.difference)} {to}. Excludes leftovers and gold. Recheck both offers before trading.</p>
    </div>:<p>Enter positive whole quantities for all three exchanges. Reduce very large lots.</p>}
  </details>
}
export function Stash({focus,minimum,load}:{focus:Key;minimum:string;load:(texts:string[])=>void}){
  const [text,set]=useState(""),[query,search]=useState(""),[picked,pick]=useState<number[]>([]);
  let rows:ReturnType<typeof stash>=[],error="";
  try{rows=stash(text,focus,minimum)}catch(e){error=(e as Error).message}
  const valid=rows.filter(r=>r.item).sort((a,b)=>b.item!.values[focus]-a.item!.values[focus]);
  return <details id="stash" className={panel}>
    <summary className={title}>Analyze a stash of rares</summary>
    <p>Paste up to 50 English rare tooltips. Each starts with Item Class. Sorted by {labels[focus]} using your priority and minimum below. Only selected items go to the analyzer and its optional history.</p>
    <label>Stash tooltips<textarea rows={5} className={field} value={text} onChange={e=>{set(e.target.value);pick([])}}/></label>
    {error&&<p role="alert">{error}</p>}
    {rows.length>0&&<>
      <p>{valid.length} analyzed · {rows.length-valid.length} skipped</p>
      {rows.map(r=>r.error&&<p key={r.i}>#{r.i+1} · {r.error}</p>)}
      <label>Filter by item or verdict<input className={field} value={query} onChange={e=>search(e.target.value)}/></label>
      <div className="max-h-80 overflow-auto">{valid.filter(r=>[r.item!.name,r.item!.base,r.verdict!.title].join(" ").toLowerCase().includes(query.trim().toLowerCase())).map(r=>
        <label key={r.i} className="block break-words border-b border-zinc-700 py-3">
          <input type="checkbox" checked={picked.includes(r.i)} disabled={!picked.includes(r.i)&&picked.length>=5} onChange={e=>pick(e.target.checked?[...picked,r.i]:picked.filter(i=>i!==r.i))}/> #{r.i+1} · {r.item!.name} · {r.item!.base} · {labels[focus]} {r.item!.values[focus]} · {r.verdict!.title}
        </label>)}</div>
      <button className={title+" rounded-lg border border-zinc-600 p-3 disabled:opacity-40"} disabled={!picked.length} onClick={()=>load(picked.map(i=>rows[i].text))}>Compare selected ({picked.length}/5)</button>
    </>}
  </details>
}
