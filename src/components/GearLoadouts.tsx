import { LoadoutComparison } from "./LoadoutComparison";
import { useState } from "react";
import { types, type Profile } from "@/lib/resistances";
import { compareGear, stats, type Totals } from "@/lib/gear";
import { nameKey, nameLimit, putLoadout, readPair, type Pair, type SaveLoadouts, type Loadout } from "@/lib/loadouts";
import type { Entry } from "@/lib/planner";

const button = "min-h-11 rounded-md border border-white/20 px-3 text-sm font-bold disabled:opacity-40";

export function GearLoadouts({revision,list,comparison,save,load,before,after,entries,level,snapshot}:{
  revision:number;snapshot?:Profile;
  list:Loadout[];comparison?:Pair;save:SaveLoadouts;load:(item:Loadout)=>void;
  before:Totals|null;after:Totals|null;entries:Entry[];level:number;
}) {
  const [selected,select] = useState("");
  const [name,setName] = useState("");
  const active = list.find(l=>l.name===selected);
  const duplicate = list.find(l=>nameKey(l.name)===nameKey(name));
  const changed = active && (name.trim()!==active.name || JSON.stringify(active.resistances)!==JSON.stringify(snapshot) || !after || stats.some(k=>active.totals[k]!==after[k]));
  function store(update:boolean) {
    if (!after || !name.trim() || (duplicate && (!update || duplicate!==active))) return;
    if (update && (!active || (active.resistances && !snapshot) ||
      !confirm("Replace "+active.name+" with the displayed name and After totals?"+(active.draft?" Changing totals clears its upgrade draft.":"")))) return;
    const next=putLoadout(list,name,after,update?selected:undefined,snapshot);
    save(next,readPair(next,comparison?.map(n=>update && n===selected?name.trim():n)));
    setName(name.trim());
    select(name.trim());
    window.gtag?.("event","gear_loadout_save",{tool:"support_gems"});
  }
  return <div className="space-y-3 border-t border-white/10 pt-4">
    <h3 className="font-bold">Gear loadouts · {list.length}</h3>
    <p className="text-zinc-300">Save After attributes with all four resistances and caps when complete. Loading a set replaces swap inputs and keeps current totals.</p>
    <p role="status" className={snapshot?"text-cyan-100":"text-amber-200"}>
      {snapshot ? "Ready to save attributes and resistances." :
        active?.resistances ? "Complete the resistance panel before updating this set. Save as new for attributes only." :
        "Attributes only. Complete the resistance panel to include all four totals and caps."}
    </p>
    <div className="flex flex-wrap items-end gap-2">
      <label className="min-w-0 grow">Loadout name
        <input className="mt-1 block w-full rounded border border-white/20 bg-black px-3 py-2 text-base"
          placeholder="Boss fights" maxLength={nameLimit} value={name} onChange={e=>setName(e.target.value)}/>
      </label>
      <button className={button+" bg-cyan-100 text-zinc-950"} disabled={!after || !name.trim() || !!duplicate}
        onClick={()=>store(false)}>Save as new</button>
      {active && <>
        <button className={button} disabled={!after || !name.trim() || !changed || (!!active.resistances && !snapshot) || (!!duplicate && duplicate!==active)}
          onClick={()=>store(true)}>Update selected</button>
        <button className={button+" text-rose-200"} onClick={()=>{
          if (!confirm("Delete "+selected+" from this character?")) return;
          const next=list.filter(l=>l!==active);
          save(next,readPair(next,comparison));
          select("");setName("");
        }}>Delete selected</button>
      </>}
    </div>
    {duplicate && duplicate!==active && <p className="text-amber-200" role="alert">That name is in use. Choose another name or load the existing set.</p>}
    {active && <p className="break-words text-cyan-100" role="status">Selected · {active.name}{changed?" · Unsaved changes":""}</p>}
    {list.length>0 && <LoadoutComparison key={revision} comparison={comparison} list={list} entries={entries} level={level} save={save}/>}
    {!!list.length && <ul className="grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
      {list.map(l=>{
        const result = before && compareGear(entries,level,before,l.totals);
        return <li key={l.name} className="min-w-0">
          <button aria-label={"Load "+l.name} aria-pressed={active===l} onClick={()=>{
            if (changed && !confirm("Discard unsaved edits and load "+l.name+"?")) return;
            select(l.name);setName(l.name);load(l);
            window.gtag?.("event","gear_loadout_load",{tool:"support_gems"});
          }} className={"h-full w-full rounded-md border p-3 text-left "+(active===l?"border-cyan-200 bg-cyan-950/50":"border-zinc-700")}>
            <span className="block break-words font-bold text-cyan-100">{l.name}{l.draft?" · Upgrade draft":""}</span>
            <span className="block text-zinc-300">{stats.map(k=>l.totals[k]+" "+k).join(" · ")}</span>
            <span className="block text-xs leading-5 text-zinc-300">{l.resistances ?
              "Uncapped / cap (%) · "+l.resistances.map((r,i)=>types[i]+" "+r.total+"/"+r.cap).join(" · ") :
              "Attributes only · No resistance data"}</span>
            {result && <span className={result.lost?"text-amber-200":"text-zinc-200"}>{result.lost} newly short · {result.gained} newly met</span>}
          </button>
        </li>;
      })}
    </ul>}
  </div>;
}
