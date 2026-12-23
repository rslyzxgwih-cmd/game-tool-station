"use client";

import { RateHistory } from "./RateHistory";
import { useState } from "react";
import { currencies, type Price } from "@/lib/weaponShelf";
import type { Plan } from "@/lib/upgradePlan";
import { exchange, readValue, type Rates } from "@/lib/gearExchange";

const field="mt-1 block min-h-11 w-full min-w-0 rounded border border-white/20 bg-zinc-950 px-2 text-base text-white aria-invalid:border-amber-300";
const units=currencies.map(unit=><option key={unit}>{unit}</option>);
type Unit=Price["unit"];

export function GearExchange({plan,now}:{plan:Plan;now:number}){
  const [rates,setRates]=useState<Rates>({});
  const [from,setFrom]=useState<Unit>("Divine Orb");
  const [to,setTo]=useState<Unit>("Exalted Orb");
  const [amount,setAmount]=useState("");
  const {convert,rows,missing,total}=exchange(plan,rates,to,now);
  const quote=convert({unit:from,amount});
  return <details className="min-w-0 rounded-lg border border-cyan-200/25 bg-cyan-950/20 px-3">
    <summary className="cursor-pointer py-3 font-semibold text-cyan-100">Currency converter · Compare gear prices</summary>
    <p className="text-zinc-300">Enter rates from your league. No live prices. Save rates to restore them later. Budgets, original quotes and buying order stay unchanged.</p>
    <div className="my-3 grid gap-3 sm:grid-cols-2">
      {currencies.slice(1).map(unit=>{
        const value=rates[unit]??"";
        const invalid=!!value.trim() && readValue(value,true)===null;
        return <label key={unit} className="min-w-0">1 {unit} in Exalted Orbs
          <input className={field} inputMode="decimal" maxLength={14} placeholder="Enter rate" value={value}
            aria-invalid={invalid} onChange={e=>setRates({...rates,[unit]:e.target.value})}/>
          {invalid && <span className="text-amber-200">Enter a positive rate with up to 9 digits and 4 decimal places.</span>}
        </label>;
      })}
    </div>
    <RateHistory rates={rates} restore={setRates} now={now}/>
    <div className="grid gap-3 sm:grid-cols-3">
      <label className="min-w-0">Amount<input className={field} inputMode="decimal" maxLength={14} value={amount}
        aria-invalid={!!amount.trim() && readValue(amount)===null} onChange={e=>setAmount(e.target.value)}/></label>
      <label className="min-w-0">From<select className={field} value={from} onChange={e=>setFrom(e.target.value as Unit)}>{units}</select></label>
      <label className="min-w-0">Show prices in<select className={field} value={to} onChange={e=>setTo(e.target.value as Unit)}>{units}</select></label>
    </div>
    <div className="my-3 flex flex-wrap items-center gap-x-4">
      <output className="min-w-0 break-words font-semibold tabular-nums text-cyan-100">{!amount.trim()?"Enter an amount to convert":quote.value===null?quote.label:"≈ "+quote.label+" "+to}</output>
      <button type="button" className="min-h-11 underline" onClick={()=>{setFrom(to);setTo(from);}}>Swap currencies</button>
      <button type="button" className="min-h-11 underline" onClick={()=>{setRates({});setAmount("");}}>Clear rates and amount</button>
    </div>
    {rows.length>0 && <section className="mb-3 border-t border-white/15 pt-3">
      <h3 className="font-semibold">All pending gear · Lowest price first</h3>
      <p role="status" className="my-2 break-words tabular-nums text-cyan-100">{missing
        ? "Total unavailable · "+missing+" of "+rows.length+" missing a price or rate"
        : "Estimated total ≈ "+total+" "+to}</p>
      <p className="text-xs text-zinc-300">Includes old quotes. Recheck prices with no date or at least 7 days old.</p>
      <ul className="mt-2 max-h-72 divide-y divide-white/10 overflow-auto">
        {rows.map(({item,value,label,due})=><li key={item.name} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <div className="min-w-0 break-words"><strong>{item.name}</strong>
            {item.amount && <p className="text-xs text-zinc-300">{item.amount} {item.unit}{due?" · Recheck price":""}</p>}
          </div>
          <span className={"min-w-0 break-words tabular-nums "+(value===null?"text-amber-200":"text-cyan-100")}>{value===null?label:"≈ "+label+" "+to}</span>
        </li>)}
      </ul>
    </section>}
  </details>;
}
