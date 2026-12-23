"use client";

import { useState } from "react";
import { currencies, type Price } from "@/lib/weaponShelf";
import { purchaseBasket, type Plan } from "@/lib/upgradePlan";

const money=(n:number)=>n.toLocaleString("en-US",{maximumFractionDigits:4});
const reasons={price:"Add a price",old:"Recheck price",target:"Above buy target",funds:"Does not fit the remaining budget"};
type Props={plan:Plan;now:number};

function Basket({plan,now,unit}:{unit:Price["unit"]}&Props){
  const [reserve,setReserve]=useState("");
  const [mode,setMode]=useState<"priority"|"quantity">("priority");
  const priority=purchaseBasket(plan,unit,now,reserve,"priority");
  const quantity=purchaseBasket(plan,unit,now,reserve,"quantity");
  const result=mode==="priority"?priority:quantity;
  return <section className="my-3 min-w-0 rounded-lg border border-white/10 bg-black/25 p-3">
    <h3 className="font-bold text-amber-100">{unit} · Budget {plan.budgets[unit]?.trim() || "not set"}</h3>
    {result.blocked!=="receipt" && result.blocked!=="budget" && <label className="my-2 flex flex-wrap items-center gap-2">
      Keep in reserve
      <input type="text" inputMode="decimal" maxLength={14} placeholder="0" aria-label={unit+" reserve"}
        value={reserve} onChange={e=>setReserve(e.target.value)} aria-invalid={result.blocked==="invalid"}
        className="min-h-11 w-36 max-w-full rounded border border-white/20 bg-zinc-950 px-2 text-base aria-invalid:border-amber-300"/>
    </label>}
    {result.blocked!==null?<p role="status" className="mt-2 break-words text-amber-200">
      {result.blocked==="receipt"?"Enter the purchase cost for "+result.name+" to check this budget.":
       result.blocked==="budget"?"Set a budget above to compare combinations.":
       result.blocked==="invalid"?"Use a non-negative reserve with up to 9 whole digits and 4 decimals.":
       "Purchases and reserve exceed the budget by "+money(result.short)+" "+unit+"."}
    </p>:<>
      <p className="mb-3 break-words tabular-nums text-zinc-300">Already spent {money(result.spent)} · Reserved {money(result.held)} · Available {money(result.available)}</p>
      <div role="group" aria-label={unit+" shopping strategy"} className="grid gap-2 sm:grid-cols-2">
        {(["priority","quantity"] as const).map(key=>{
          const option=key==="priority"?priority:quantity;
          if(option.blocked!==null)return null;
          return <button type="button" key={key} aria-pressed={mode===key} onClick={()=>setMode(key)}
            className="min-h-11 min-w-0 rounded-lg border border-white/20 p-3 text-left aria-pressed:border-cyan-200 aria-pressed:bg-cyan-950/60">
            <strong className="block text-cyan-100">{key==="priority"?"Priority first":"Most items"}</strong>
            <span className="block break-words tabular-nums">{option.selected.length} selected · {money(option.cost)} {unit}</span>
            <span className="block text-xs text-zinc-300">{option.selected.filter(i=>i.priority==="Essential").length} essential · {money(option.left)} left</span>
          </button>;
        })}
      </div>
      <p className="mt-3 text-xs text-zinc-300">{mode==="priority"?"Maximize Essential items first, then Standard, then Optional. Cheapest first within each tier.":"Buy the cheapest items first. Higher priority breaks price ties."}</p>
      <p role="status" className="mt-2 break-words font-semibold tabular-nums text-cyan-100">{result.selected.length
        ? "Bundle cost "+money(result.cost)+" · "+money(result.left)+" "+unit+" left after reserve"
        : "No pending items fit these conditions."}</p>
      <ul className="divide-y divide-white/10">
        {result.selected.map(item=><li key={item.name} className="flex flex-wrap justify-between gap-2 py-2">
          <span className="min-w-0 break-words">{item.name} · {item.priority??"Standard"}</span>
          <strong className="tabular-nums">{item.amount} {unit}</strong>
        </li>)}
      </ul>
      {result.excluded.length>0 && <details>
        <summary className="cursor-pointer py-3 text-amber-100">Not included · {result.excluded.length}</summary>
        <ul className="divide-y divide-white/10 text-zinc-300">
          {result.excluded.map(({item,reason})=><li key={item.name} className="break-words py-2">{item.name} · {reasons[reason]}{item.amount?" · "+item.amount+" "+unit:""}</li>)}
        </ul>
      </details>}
    </>}
  </section>;
}

export function GearBasket({plan,now}:Props){
  const units=currencies.filter(unit=>plan.items.some(item=>!item.bought && item.unit===unit));
  if(!units.length)return null;
  return <details className="min-w-0 rounded-lg border border-cyan-200/25 bg-cyan-950/20 px-3">
    <summary className="cursor-pointer py-3 font-semibold text-cyan-100">What can I buy together?</summary>
    <p className="text-zinc-300">Uses saved budgets and all pending items, even when filtered. Each currency stays separate. Only quotes under 7 days old at or below any buy target qualify. Reserves are temporary and no purchases are recorded.</p>
    {units.map(unit=><Basket key={unit} plan={plan} now={now} unit={unit}/>)}
  </details>;
}
