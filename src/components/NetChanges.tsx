import { useState } from "react";
import { attributeKeys, capKeys, resistanceKeys, previewChanges, type Changes } from "@/lib/netChanges";
import type { Entry } from "@/lib/planner";
import { nameKey, nameLimit, upgradeName, type Loadout } from "@/lib/loadouts";
import { stats } from "@/lib/gear";

export function NetChanges({base,entries,level,list,addPreview}:{
  base:Loadout; entries:Entry[]; level:number; list:Loadout[]; addPreview:(name:string,item:Loadout)=>void;
}) {
  const [inputs,setInputs]=useState<Changes>({});
  const [name,setName]=useState(()=>upgradeName(list,base.name));
  const duplicate=list.some(item=>nameKey(item.name)===nameKey(name));
  const preview=previewChanges(base,inputs,entries,level);
  const field=(key:keyof Changes)=><label key={key} className="min-w-0">
    {key}
    <input aria-label={"Net "+key} type="text" placeholder="0" autoComplete="off"
      className="mt-1 block min-h-11 w-full rounded border border-white/20 bg-black px-2 text-base"
      value={inputs[key]??""} onChange={e=>setInputs({...inputs,[key]:e.target.value})}/>
  </label>;
  return <details className="mb-4 rounded-md border border-white/20 p-3 text-sm">
    <summary className="cursor-pointer break-words py-2 font-bold text-cyan-100">Test an upgrade on {base.name}</summary>
    <p className="my-2 text-zinc-300">Enter new bonuses minus old bonuses. Replacing +6 Dex with +10 Dex means +4. Enter shared bonuses once. Blanks count as zero.</p>
    <p className="mb-3 text-xs text-zinc-400">Switching target sets clears unsaved changes. Copy checklist uses the saved set.</p>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{attributeKeys.map(field)}</div>
    {base.resistances && <>
      <h5 className="mb-2 mt-4 font-semibold">Resistance changes in percentage points</h5>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">{resistanceKeys.map(field)}</div>
      <h5 className="mt-4 font-semibold">Maximum resistance changes</h5>
      <p className="mb-2 text-zinc-300">Enter +2 to raise a cap from 75% to 77%. Leave unchanged caps blank. Each final cap must be 0–90%.</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {capKeys.map((key,i)=><div key={key} className="min-w-0">
          {field(key)}
          <span className="text-xs text-zinc-400">Saved cap {base.resistances?.[i].cap}%</span>
        </div>)}
      </div>
    </>}
    <div role="status" className="mt-3 space-y-2">
      {!preview ? <p>Enter a change to preview the remaining gaps.</p> : preview.error ?
        <p className="text-amber-200">{preview.error}</p> : preview.proposed && <>
          <p className="font-semibold text-cyan-100">{stats.map(k=>preview.proposed.totals[k]+" "+k).join(" · ")}</p>
          {preview.gear.rows.filter(r=>r.state==="lost" || r.state==="gained").map(r=>
            <p key={r.entry.slug} className={r.state==="lost"?"text-amber-200":"text-cyan-200"}>
              {r.entry.name} · {r.state==="lost"?"Newly short "+r.gaps.join(", "):"Requirements now met"}
            </p>)}
          {preview.resists?.map(r=><div key={r.type} className="border-t border-white/10 pt-2 tabular-nums">
            <div className="flex flex-wrap justify-between gap-x-2">
              <strong>{r.type}</strong>
              <span className={r.delta<0?"text-amber-200":r.delta>0?"text-cyan-200":"text-zinc-200"}>
                Effective {r.before}% → {r.after}%
              </span>
            </div>
            <p className="text-zinc-300">Cap {r.oldCap}% → {r.cap}% · {r.margin<0 ?
              -r.margin+" below cap" : r.margin===0 ? "At cap" : r.margin+" above cap"}</p>
          </div>)}
          {preview.lines.map(line=><p key={line}>{line}</p>)}
        </>}
    </div>
    {preview?.proposed && <div className="mt-4 space-y-2 border-t border-cyan-300/20 pt-3">
      <label className="block font-semibold">New loadout name
        <input className="mt-1 block min-h-11 w-full rounded border border-white/20 bg-black px-2 text-base"
          maxLength={nameLimit} value={name} onChange={e=>setName(e.target.value)} aria-invalid={duplicate || !name.trim()}/>
      </label>
      {duplicate && <p role="alert" className="text-amber-200">Name already used. Choose a different name.</p>}
      <p className="text-zinc-300">{preview.proposed.resistances ?
        "Save final attributes, uncapped resistances and caps." : "Save attributes only. This set has no resistance data."} The original stays unchanged.</p>
      <button className="min-h-11 rounded bg-cyan-100 px-3 font-bold text-zinc-950 disabled:opacity-40"
        disabled={!name.trim() || duplicate} onClick={()=>{
          if (preview.proposed && name.trim() && !duplicate) addPreview(name,preview.proposed);
        }}>Save preview &amp; compare</button>
    </div>}
    <button className="mt-2 min-h-11 underline" onClick={()=>{setInputs({});setName(upgradeName(list,base.name));}}>Reset preview</button>
  </details>;
}
