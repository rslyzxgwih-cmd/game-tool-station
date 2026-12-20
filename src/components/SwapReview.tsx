import { UpgradeValue } from "./UpgradeValue";
import { useState } from "react";
import { reviewSwap, type ResistanceResults } from "@/lib/swapReview";
import type { compareGear, Totals } from "@/lib/gear";

export function SwapReview({before,after,gear,res,scope}:{
  before:Totals|null;after:Totals|null;gear:ReturnType<typeof compareGear>|null;
  res:ResistanceResults;scope:string;
}) {
  const [copy,setCopy]=useState<{text:string;ok:boolean}|null>(null);
  const r=reviewSwap(before,after,gear,res);
  const groups:[string,string[],string][]=[
    ["New or larger losses",r.risks,"text-amber-200"],
    ["Still below target",r.remaining,"text-orange-200"],
    ["Improvements",r.gains,"text-cyan-200"],
    ["Overcap changes",r.buffer,"text-zinc-200"],
    ["Not assessed",r.missing,"text-zinc-300"],
  ];
  const coverage=scope+" · "+r.checked+(r.checked===1?" skill checked · ":" skills checked · ")+r.resCount+"/4 resistances";
  const fix=r.fix.length?"To cover starting attributes at this level · "+r.fix.join(", "):"";
  const note="Uses the displayed values. Check that both panels describe the same swap. Blank item bonuses count as zero. The checklist excludes damage, life, weapon type and conditional effects.";
  const text=[r.heading,coverage,r.changes.join(" · "),fix,...groups.flatMap(([title,items])=>items.length?[title,...items]:[]),note].filter(Boolean).join("\n");
  return <section id="swap-review" className="scroll-mt-40 space-y-3 rounded-xl border border-cyan-200/25 bg-zinc-950 p-4 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-base font-bold">Swap review</h2><p className="text-zinc-300">{coverage}</p></div>
      <button className="min-h-11 rounded-md border border-white/20 px-3 font-bold" onClick={async()=>{
        try {await navigator.clipboard.writeText(text);setCopy({text,ok:true});}
        catch {setCopy({text,ok:false});}
      }}>Copy review</button>
    </div>
    {copy?.text===text && (copy.ok?<p role="status">Review copied.</p>:<label>Copy manually<textarea readOnly className="block w-full bg-zinc-900" rows={5} value={text} onFocus={e=>e.target.select()}/></label>)}
    <div className="rounded-md bg-white/5 p-3" role="status">
      <p className={"font-bold "+(r.risks.length?"text-amber-200":"text-white")}>{r.heading}</p>
      {!!r.changes.length && <p className="mt-1 tabular-nums">{r.changes.join(" · ")}</p>}
      {fix && <p className="mt-1 text-amber-100">{fix}</p>}
    </div>
    <div className="grid gap-3 sm:grid-cols-2">{groups.map(([title,items,color])=>items.length>0 &&
      <div key={title} className="min-w-0 border-l-2 border-white/20 pl-3">
        <h3 className={"font-semibold "+color}>{title}</h3>
        <ul className="mt-1 max-h-48 space-y-1 overflow-y-auto text-zinc-300">{items.map(item=><li key={item}>{item}</li>)}</ul>
      </div>)}</div>
    <UpgradeValue scope="Current → After" before={before} after={after} gear={gear} res={res}/>
    <p className="text-xs leading-5 text-zinc-400">{note} Changes in resistance use percentage points (pp).</p>
  </section>;
}
