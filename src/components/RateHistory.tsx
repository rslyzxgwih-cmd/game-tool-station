"use client";

import { useEffect,useState } from "react";
import type { Rates } from "@/lib/gearExchange";
import { cleanRates,loadRates,rateChange,rateKey,rateUnits,removeRate,saveRates,type Snapshot } from "@/lib/rateHistory";

export function RateHistory({rates,restore,now}:{rates:Rates;restore:(r:Rates)=>void;now:number}){
  const [rows,setRows]=useState<Snapshot[]>([]);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const [broken,setBroken]=useState(false);
  useEffect(()=>{
    function refresh(){
      setMessage("");
      try{setRows(loadRates(localStorage));setBroken(false);setError("");}
      catch{setRows([]);setBroken(true);setError("Cannot read saved rates. Manual conversion still works.");}
    }
    refresh();
    function sync(e:StorageEvent){if(e.key===rateKey || e.key===null)refresh();}
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[]);
  function change(action:()=>Snapshot[],note:string){
    try{setRows(action());setBroken(false);setError("");setMessage(note);}
    catch{setMessage("");setError("Could not update saved rates. Check browser storage.");}
  }
  // 存档组件可单独重绘，不能用上一次父组件渲染的时间判定新记录来自未来。
  const current=Math.max(now,Date.now());
  const latest=rows[0];
  const changes=rateUnits.map(unit=>({unit,text:rateChange(rates[unit],latest?.rates[unit])}))
    .filter(entry=>entry.text && entry.text!=="Unchanged");
  return <section className="mb-4 border-b border-white/15 pb-3">
    <div className="flex flex-wrap items-center gap-x-3">
      <button type="button" className="min-h-11 rounded border border-cyan-200/40 px-3 font-semibold text-cyan-100 disabled:opacity-50"
        disabled={broken || !cleanRates(rates)}
        onClick={()=>change(()=>saveRates(localStorage,rates,Date.now()),"Rates saved on this device.")}>Save rates</button>
      <span className="text-xs text-zinc-300">Up to 6 manual snapshots · Shared across characters in this browser</span>
    </div>
    {changes.length>0 && <div className="mt-2 text-xs text-cyan-100">
      <p>Compared with your latest save</p>
      {changes.map(({unit,text})=><p key={unit}>{unit} · {text}</p>)}
    </div>}
    {message && <p role="status" className="mt-2 text-cyan-100">{message}</p>}
    {error && <p role="alert" className="mt-2 text-amber-200">{error}</p>}
    {broken && <button type="button" className="min-h-11 underline" onClick={()=>{
      if(confirm("Clear saved exchange rates in this browser? Gear and budgets will stay."))change(()=>{localStorage.removeItem(rateKey);return [];},"Saved rates cleared.");
    }}>Clear unreadable history</button>}
    {latest && <details>
      <summary className="cursor-pointer py-3 font-medium text-cyan-100">Saved rates ({rows.length}) · {new Date(latest.at).toLocaleString()}</summary>
      <p className="text-xs text-zinc-300">Exalted Orbs per unit. Changes compare adjacent saves. Check the league before restoring.</p>
      <ul className="divide-y divide-white/10">
        {rows.map(({at,rates:saved},i)=><li key={at} className="flex flex-wrap items-center justify-between gap-x-4 py-2">
          <div className="min-w-0 break-words tabular-nums">
            <time className="text-xs text-zinc-300" dateTime={new Date(at).toISOString()}>{new Date(at).toLocaleString()}</time>
            {(at>current || current-at>=7*86400000) && <span className="text-xs text-amber-200"> · Recheck rates</span>}
            {rateUnits.map(unit=>{
              const change=rateChange(saved[unit],rows[i+1]?.rates[unit]);
              return <p key={unit}>{unit} · {saved[unit]??"—"} {change && <span className="text-cyan-100"> · {change}</span>}</p>;
            })}
          </div>
          <div className="flex gap-4">
            <button type="button" className="min-h-11 font-semibold text-cyan-100 underline" onClick={()=>{
              if(rateUnits.some(u=>rates[u]?.trim() && rates[u]?.trim()!==saved[u]) && !confirm("Replace both rate fields? Missing rates will be cleared."))return;
              restore({...saved});setError("");setMessage("Restored rates from "+new Date(at).toLocaleString()+". Check prices before buying.");
            }}>Restore</button>
            <button type="button" className="min-h-11 underline" onClick={()=>{
              if(confirm("Delete this rate snapshot?"))change(()=>removeRate(localStorage,at),"Snapshot deleted. Current inputs are unchanged.");
            }}>Delete</button>
          </div>
        </li>)}
      </ul>
    </details>}
  </section>;
}
