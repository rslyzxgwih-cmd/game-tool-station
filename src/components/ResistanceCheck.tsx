import { GearCheck } from "./GearCheck";
import { replaceSide } from "@/lib/resistanceText";
import { useState, type ComponentProps } from "react";
import { afterProfile, clearResistanceRows, loadResistanceRows, baseline, compareResistance, initialRows, types, type Profile, type SwapRow } from "@/lib/resistances";

const button="min-h-11 rounded-md border border-white/20 px-3 font-bold disabled:opacity-40";
const colors=["text-orange-300","text-sky-200","text-yellow-200","text-purple-300"];
const margin=(n:number)=>n===0?"At cap":Math.abs(n)+(n<0?" short":" over");
const columns:[Exclude<keyof SwapRow,'direct'>,string][]=[["total","Uncapped"],["cap","Cap"],["newCap","New cap"],["old","Old item"],["next","New item"]];

function field(label:string,name:string,value:string,change:(v:string)=>void,placeholder="0") {
  return <label key={name} className="min-w-0 text-xs text-zinc-300">{label}
    <input className="mt-1 block min-h-11 w-full min-w-0 rounded border border-white/15 bg-black px-2 text-base tabular-nums text-white"
      aria-label={name} placeholder={placeholder} value={value} onChange={e=>change(e.target.value)}/>
  </label>;
}

export function GearTools({profile,saveResistance,temporary,...gear}:Omit<ComponentProps<typeof GearCheck>,"applyRes"|"children"|"res"|"resOpen"|"loadResistance"|"snapshot"> & {
  profile?:Profile;saveResistance:(p?:Profile)=>void;temporary:boolean;
}) {
  const [open,setOpen]=useState(false);
  const [rows,setRows]=useState(()=>initialRows(profile));
  const [oldAll,setOldAll]=useState(""), [newAll,setNewAll]=useState("");
  const direct=rows[0].direct!==undefined;
  const snapshot=afterProfile(rows,oldAll,newAll);
  const current=baseline(rows);
  const saved=!!profile && !!current && current.every((r,i)=>r.total===profile[i].total && r.cap===profile[i].cap);
  const results=types.map((type,i)=>compareResistance(type,rows[i],oldAll,newAll));
  const checked=results.filter(r=>"margin" in r && r.margin!==undefined);
  const short=checked.filter(r=>r.margin!==undefined && r.margin<0).length;
  function clearSwap(){
    setOldAll("");setNewAll("");
    setRows(clearResistanceRows(rows));
  }
  return <GearCheck {...gear} res={results} resOpen={open} snapshot={snapshot} loadResistance={values=>{
    setOldAll("");setNewAll("");
    setRows(previous=>loadResistanceRows(previous,values));
    setOpen(true);
  }} applyRes={(side,res)=>{
    setRows(previous=>replaceSide(previous.map(r=>({...r,direct:undefined})),side,res));
    (side==="Old"?setOldAll:setNewAll)(res.Elemental);
    setOpen(true);
  }}>
  <section id="resistance-check" className="scroll-mt-40 rounded-xl border border-white/15 bg-zinc-950 p-4 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h2 className="text-base font-bold">Resistance calculator</h2>
        <p className="text-zinc-300">Fire, cold, lightning and chaos · {profile?"Baseline available":"Check a gear swap"}</p></div>
      <button aria-expanded={open} className={button+" text-cyan-100"} onClick={()=>{
        if(!open) window.gtag?.("event","resistance_open",{tool:"support_gems"});
        setOpen(!open);
      }}>{open?"Close resistances":"Compare resistances"}</button>
    </div>
    {open && <div className="mt-4 space-y-4">
      <p className="max-w-3xl leading-6 text-zinc-300">To import bonuses, use Compare gear → Item bonuses above. Start with uncapped totals including the old item and current penalties. Use whole percentages such as 92 or −15. Enter flat bonuses only. Leave missing bonuses blank. New cap defaults to your current cap.</p>
      {direct ? <div className="space-y-2 rounded-md bg-cyan-950/30 p-3">
        <p className="font-bold">After totals · Uncapped</p>
        <p>{snapshot ? "Compare the displayed totals with your current baseline." : "Incomplete resistance data. Fill each After field to include resistances in this loadout."}</p>
        <button className={button} onClick={clearSwap}>Switch to item bonuses</button>
      </div> : <div className="flex flex-wrap items-end gap-3 rounded-md bg-cyan-950/30 p-3">
        <div className="min-w-0 flex-1 basis-52">
          <h3 className="font-bold text-cyan-100">All elemental resistances</h3>
          <p>Enter this bonus once. It affects fire, cold and lightning only.</p>
        </div>
        <div className="grid min-w-0 flex-1 basis-52 grid-cols-2 gap-2">
          {field("Old item","Old all elemental",oldAll,setOldAll)}
          {field("New item","New all elemental",newAll,setNewAll)}
        </div>
      </div>}
      <p role="status" className="font-bold">{checked.length} of 4 checked · {short} below cap after swap</p>
      <div className="grid gap-3 md:grid-cols-2">
        {types.map((type,i)=>{
          const row=rows[i],result=results[i];
          return <fieldset key={type} className="min-w-0 rounded-lg border border-white/15 p-3">
            <legend className={"px-1 font-bold "+colors[i]}>{type} %</legend>
            <div className="grid grid-cols-3 gap-2">
              {columns.filter(([k])=>!direct || (k!=="old" && k!=="next")).map(([k,label])=>field(label,type+" "+label,row[k],
                v=>setRows(rows.map((r,j)=>i===j?{...r,[k]:v}:r)),k==="newCap"?row.cap:k==="total"?"—":"0"))}
              {direct && field("After",type+" After",row.direct??"",
                v=>setRows(rows.map((r,j)=>i===j?{...r,direct:v}:r)),"—")}
            </div>
            {"after" in result && result.after!==undefined ?
              <div className="mt-3 space-y-1 tabular-nums">
                <p className="font-bold">Capped · {result.current}% → {result.effective}% ({result.change>0?"+":""}{result.change} pp)</p>
                <p>After uncapped · {result.after}%</p>
                <p className={result.margin<0?"text-amber-200":"text-cyan-100"}>{margin(result.previous)} → {margin(result.margin)}</p>
              </div> : <p className="mt-3 text-zinc-400">{result.error}</p>}
          </fieldset>;
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={button+" text-cyan-100"} disabled={!current||saved} onClick={()=>current && saveResistance(current)}>
          {saved?(temporary?"Baseline in this tab":"Baseline saved"):"Save current resistances"}</button>
        <a href="#swap-review" className="inline-flex min-h-11 items-center font-bold text-cyan-200 underline">Review swap ↓</a>
        {!direct && <button className={button} onClick={clearSwap}>Clear swap</button>}
        {profile && <button className={button} onClick={()=>saveResistance(undefined)}>Forget baseline</button>}
      </div>
      <p className="text-xs leading-5 text-zinc-400">Fill all four totals to save this character’s current values and caps. Named loadouts can store all four uncapped After totals and their caps. Individual bonuses are temporary. Gaps and changes use percentage points (pp). This estimates cap effects only. Verify conditional modifiers in game. <a className="underline" href="https://poe2db.tw/us/Elemental_Damage_Types">Resistance reference</a></p>
    </div>}
  </section></GearCheck>;
}
