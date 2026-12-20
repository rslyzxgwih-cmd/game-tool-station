import type { RankedSwap } from "./LoadoutRanking";
import { useState, useImperativeHandle, useRef, type Ref } from "react";
import { currencies, emptyPrice, readShelf, shelfKey, type Comparison, type Price } from "@/lib/weaponShelf";
import { damageReturn, savedDamage, swapImpact } from "@/lib/upgradeValue";
import type { Totals, compareGear } from "@/lib/gear";
import type { ResistanceResults } from "@/lib/swapReview";

const field="mt-1 block w-full min-h-11 rounded border border-white/20 bg-zinc-950 px-2 text-base";
const fmt=(n:number)=>n!==0 && Math.abs(n)<0.0001?(n<0?"−":"")+"<0.0001":n.toLocaleString("en-US",{maximumFractionDigits:4});
const signed=(n:number)=>(n>0?"+":"")+fmt(n);

export function UpgradeValue({before,after,gear,res,scope,analysis}:{
  analysis?:Ref<(row:RankedSwap)=>void>;
  before:Totals|null;after:Totals|null;gear:ReturnType<typeof compareGear>|null;res:ResistanceResults;scope:string;
}){
  const [values,setValues]=useState({...emptyPrice,from:"",to:""});
  const [history,setHistory]=useState<Comparison[]>([]);
  const [unavailable,setUnavailable]=useState(false);
  const [open,setOpen]=useState(false);
  const panel=useRef<HTMLElement>(null);
  function loadHistory(){
    try{setHistory(readShelf(localStorage.getItem(shelfKey)).history);setUnavailable(false);}
    catch{setHistory([]);setUnavailable(true);}
  }
  useImperativeHandle(analysis,()=>({from,to,unit,amount}:RankedSwap)=>{
    setValues({from,to,unit,amount});
    loadHistory();setOpen(true);
    window.gtag?.("event","gear_value_open",{tool:"support_gems",placement:"loadout_rank"});
    requestAnimationFrame(()=>{
      panel.current?.focus({preventScroll:true});
      panel.current?.scrollIntoView({block:"start"});
    });
  });
  const {from,to,amount,unit}=values;
  const impact=swapImpact(before,after,gear,res);
  let result:ReturnType<typeof damageReturn>|undefined,error="";
  try{result=damageReturn(from,to,amount);}
  catch(e){error=(e as Error).message.replace("price","number");}
  const damage=result?.damage;
  const loss=impact.losses || (damage && damage.delta<0);
  return <section ref={panel} tabIndex={-1} className="scroll-mt-40 mb-3 rounded-lg border border-amber-200/25 bg-amber-100/5 p-3 text-sm">
    <button className="min-h-11 w-full text-left font-bold text-amber-100" aria-expanded={open} onClick={()=>{
      if(!open){
        loadHistory();
        window.gtag?.("event","gear_value_open",{tool:"support_gems"});
      }
      setOpen(!open);
    }}>{open?"Hide upgrade value":"Analyze upgrade value"} · {scope}</button>
    {open && <div className="space-y-3">
      <p className="text-zinc-300">Use the same swap for both panels. Weapon DPS is a separate estimate of base damage per second. Skill modifiers and life are excluded. Inputs here are temporary.</p>
      {unavailable && <p>Saved weapon history unavailable. Enter values manually.</p>}
      {!!history.length && <label className="block min-w-0">Load weapon comparison · replaces DPS and cost
        <select className={field} value="" onChange={e=>{
          const saved=history.find(h=>String(h.time)===e.target.value);
          if(saved)setValues(savedDamage(saved));
        }}>
          <option value="" disabled>Choose matching A → B</option>
          {history.map(h=>{
            const row=savedDamage(h);
            return <option key={h.time} value={h.time}>{row.from} → {row.to} DPS · {row.amount||"Unpriced"} {row.unit} · {new Date(h.time).toLocaleString()}</option>;
          })}
        </select>
      </label>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(["from","to","amount"] as const).map((key,i)=><label key={key} className="min-w-0">
          {["From weapon DPS","To weapon DPS","Net swap cost"][i]}
          <input className={field} inputMode="decimal" placeholder="Optional" maxLength={24} value={values[key]}
            onChange={e=>setValues({...values,[key]:e.target.value})}/>
        </label>)}
        <label className="min-w-0">Cost currency
          <select className={field} value={unit} onChange={e=>setValues({...values,unit:e.target.value as Price["unit"],amount:""})}>
            {currencies.map(c=><option key={c}>{c}</option>)}
          </select>
        </label>
      </div>
      {error && <p className="text-amber-200" role="alert">{error}</p>}
      <div aria-live="polite" className="space-y-2">
        <p className={"font-bold "+(loss?"text-amber-200":"text-cyan-100")}>{loss?"Check losses before spending":impact.partial?"Partial coverage":"No new losses in checked stats"}</p>
        <p>{impact.checked} skills checked · {impact.covered}/4 resistances{impact.partial?" · Some checks unavailable":""}</p>
        {damage && <p className={damage.delta<0?"text-amber-200":"text-cyan-100"}>
          {signed(damage.delta)} weapon DPS{damage.percent!==null?" ("+signed(damage.percent)+"%)":""}
          {damage.rate!==null?" · "+fmt(damage.rate)+" "+unit+" per extra DPS":damage.delta<=0?" · No DPS gain":""}</p>}
        {impact.lines.map(line=><div className="flex flex-wrap justify-between gap-1 border-t border-white/10 pt-2" key={line.label}>
          <span className={line.delta<0?"text-amber-200":line.delta>0?"text-cyan-100":"text-zinc-300"}>{line.label} · {line.detail}</span>
          {line.delta>0 && result?.cost!=null && <span>{fmt(result.cost/line.delta)} {unit} per point gained</span>}
        </div>)}
        {gear && <p>{gear.gained} newly met · {gear.lost} newly short on starting attributes</p>}
      </div>
      <p className="text-xs leading-5 text-zinc-400">Net cost = purchase price minus resale proceeds. Each rate uses the full cost independently. Resistance gains use effective percentage points up to the cap. Attribute gains count only points that close a requirement gap.</p>
    </div>}
  </section>;
}
