"use client";

import { useState } from "react";
import { compareFocus, type DamageFocus } from "@/lib/weaponFocus";

const labels = { physical: "Physical", elemental: "Elemental", chaos: "Chaos" };
const types = Object.keys(labels) as DamageFocus[];
const format = (n:number) => n.toLocaleString("en-US", { maximumFractionDigits: 4 });

export function WeaponFocus({a,b}: Parameters<typeof compareFocus>[0]) {
  const [focus, setFocus] = useState<DamageFocus>("physical");
  const [example,setExample]=useState(false);
  const actual=compareFocus({a,b},focus);
  const result=actual??(example?compareFocus({
    a:{physical:100,elemental:80,chaos:0,total:180},
    b:{physical:140,elemental:10,chaos:10,total:160},
  },focus):null);
  return <section id="damage-focus" className="scroll-mt-48 rounded-xl border border-amber-200/25 bg-zinc-950 p-5">
    <p className="text-xs font-bold uppercase tracking-widest text-amber-200">Advanced comparison</p>
    <h2 className="mt-1 text-lg font-bold text-white">Which weapon wins for your damage type?</h2>
    <div role="group" aria-label="Damage type" className="my-4 flex flex-wrap gap-2">
      {types.map(k=><button key={k} type="button" aria-pressed={focus===k} onClick={()=>setFocus(k)}
        className={"min-h-11 rounded-md border px-3 text-sm font-bold "+(focus===k?"border-amber-200 bg-amber-200 text-black":"border-white/20 text-white hover:border-amber-200")}>{labels[k]}</button>)}
    </div>
    {!actual && <button type="button" className="mb-2 min-h-11 text-sm text-cyan-200 underline" onClick={()=>setExample(!example)}>
      {example?"Sample only · Hide example":"Show a worked example"}
    </button>}
    <div aria-live="polite">
      {result ? <>
        {(["A","B"] as const).map(key=><div key={key} className="mt-3">
          <div className="flex flex-wrap justify-between gap-1 text-sm tabular-nums"><strong>Weapon {key}</strong>
            <span>{format(result[key].value)} DPS · {format(result[key].share)}% of total</span></div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
            <div className={key==="A"?"h-full bg-cyan-300":"h-full bg-amber-200"} style={{width:result[key].width+"%"}}/>
          </div>
        </div>)}
        <p className="mt-4 font-semibold text-white">{result.delta===0 ? "Both weapons have the same "+labels[focus].toLowerCase()+" DPS." :
          "Weapon "+(result.delta>0?"B":"A")+" leads by "+format(Math.abs(result.delta))+" "+labels[focus].toLowerCase()+" DPS."}</p>
        {result.reversal && <p className="mt-2 text-amber-200">The other weapon wins on total DPS. Check which damage your skill actually scales before buying.</p>}
      </> : <p>Enter two weapons above or try the example without changing your items.</p>}
    </div>
    <p className="mt-3 text-xs leading-5 text-zinc-400">Weapon stats only. Bars compare the selected type across both weapons. Percentages show its share of each weapon’s total. Skill conversion, modifiers and enemy defences are excluded.</p>
  </section>;
}
