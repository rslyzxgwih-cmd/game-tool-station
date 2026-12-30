"use client";

import {useEffect,useState} from "react";
import {gearReport,readGear,validGear,type Owned} from "@/lib/marketGear";
import type {Quote} from "@/lib/market";

const action="min-h-11 rounded border border-cyan-300/40 px-3 text-sm text-cyan-100 hover:bg-cyan-100/10";
const field="mt-1 block w-full rounded border border-zinc-600 bg-black p-2";
function amount(n:number|null){
  if(n===null)return "Unavailable";
  return n.toLocaleString("en-US",{maximumFractionDigits:4})+" ex";
}

export function useGear(key:string){
  function load(){
    try{return readGear(localStorage.getItem(key))}catch{return null}
  }
  const [gear,set]=useState(load);
  const [error,fail]=useState("");
  useEffect(()=>{
    const sync=()=>set(load());
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[key]);
  function save(next:Owned|null,previous?:Owned){
    const list=load();
    if(!list || (next && !validGear(next)))return false;
    const id=previous?.id??next?.id;
    const old=list.find(x=>x.id===id);
    if(JSON.stringify(previous)!==JSON.stringify(old)){
      set(list);fail("Inventory changed in another tab. Check the latest entry before editing.");return false;
    }
    const updated=list.filter(x=>x.id!==id);
    if(next)updated.push(next);
    try{
      if(updated.length)localStorage.setItem(key,JSON.stringify(updated));
      else localStorage.removeItem(key);
      set(updated);fail("");return true;
    }catch{fail("Could not save gear. Check your browser storage.");return false}
  }
  return {gear,save,error:gear===null?"Inventory unavailable. Check browser storage. Existing records were left untouched.":error};
}

type Store=ReturnType<typeof useGear>;
export function GearEditor({store,id,name}:{store:Store;id:number;name:string}){
  const current=store.gear?.find(x=>x.id===id);
  const [draft,edit]=useState<{qty:string;paid:string;sell:string;before?:Owned}>();
  const [remove,confirm]=useState(false);
  if(!store.gear)return null;
  if(remove && current)return <div className="flex flex-wrap items-center gap-2">
    Remove {name} from owned gear?
    <button type="button" className={action} onClick={()=>{store.save(null,current);confirm(false)}}>Confirm removal</button>
    <button type="button" className={action} onClick={()=>confirm(false)}>Cancel</button>
  </div>;
  if(!draft)return <button type="button" className={action} aria-label={(current?"Edit owned ":"Record owned ")+name}
    onClick={()=>edit({qty:String(current?.qty??1),paid:current?.paid??"",sell:current?.sell??"",before:current})}>
    {current?"Owned × "+current.qty+" · Edit":"Record as owned"}</button>;
  const next={id,name,qty:Number(draft.qty),paid:draft.paid.trim(),sell:draft.sell.trim()||undefined};
  const valid=/^[1-9][0-9]{0,2}$/.test(draft.qty) && validGear(next);
  return <div className="w-full rounded border border-zinc-700 p-3">
    <div className="grid gap-3 sm:grid-cols-2">
      <label>Quantity<input className={field} inputMode="numeric" maxLength={3} value={draft.qty} onChange={e=>edit({...draft,qty:e.target.value})}/></label>
      <label>Average paid per item (ex)<input className={field} inputMode="decimal" placeholder="Unknown" maxLength={14} value={draft.paid} onChange={e=>edit({...draft,paid:e.target.value})}/></label>
      <label>Sell alert at or above (ex each)<input className={field} inputMode="decimal" placeholder="Optional" maxLength={14} value={draft.sell} onChange={e=>edit({...draft,sell:e.target.value})}/></label>
    </div>
    <p className="my-2">{valid?"Leave cost blank for unknown or use 0 for a drop. Clear the sell price to disable its alert.":"Use 1–999 copies, non-negative cost and a positive target if set. Up to 9 whole digits and 4 decimals."}</p>
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={!valid} className={action+" disabled:opacity-40"} onClick={()=>{if(store.save(next,draft.before))edit(undefined)}}>Save gear</button>
      <button type="button" className={action} onClick={()=>edit(undefined)}>Cancel</button>
      {current && <button type="button" className={action} onClick={()=>{edit(undefined);confirm(true)}}>Remove gear</button>}
    </div>
  </div>;
}

export function OwnedGroup({storageKey,rows}:{storageKey:string;rows:Quote[]}){
  const store=useGear(storageKey);
  const report=gearReport(store.gear??[],rows,Date.now());
  return <div className="text-sm">
    {store.error && <p role="alert">{store.error}</p>}
    {store.gear && !report.units && <p>No owned items left in this group.</p>}
    {report.units>0 && <div className="my-3 grid gap-3 sm:grid-cols-2">
      <p className="rounded border border-cyan-900 bg-cyan-950/20 p-4">Recent value · {report.priced}/{report.units} copies<strong className="block text-xl text-cyan-100">{amount(report.value)}</strong></p>
      <p className="rounded border border-amber-200/25 bg-amber-200/5 p-4">Value minus cost · {report.compared}/{report.units} copies<strong className="block text-xl text-amber-100">{amount(report.difference)}</strong></p>
    </div>}
    {report.items.map(({item,estimate,cost,gap,daily,point})=><article key={item.id} className="border-b border-zinc-800 py-4 leading-6">
      <h4 className="font-bold text-amber-100">{item.name} × {item.qty}</h4>
      <p>{point?amount(point.price)+" each · "+new Date(point.time).toISOString().slice(0,10)+" UTC":"No matching quote"}{point && estimate===null?" · Excluded as stale":""}</p>
      <p>Estimated value {amount(estimate)} · Total paid {cost===null?"Unknown":amount(cost)}</p>
      <p className="mb-2">Value minus cost {amount(gap)} · One-day change {amount(daily)}</p>
      <GearEditor store={store} id={item.id} name={item.name}/>
    </article>)}
  </div>
}
