import { UpgradeList, type ListActions } from "./UpgradeList";
import { WeaponRanking } from "./WeaponRanking";
import { useEffect, useRef, useState } from "react";
import { weaponDps, type Weapon } from "@/lib/weaponDps";
import { weaponQuoteAge, enteredPrice, currencies, nameId, readShelf, shelfKey, updateShelf, upgradeCost, type Price, type Comparison, type Shelf } from "@/lib/weaponShelf";

const button="min-h-11 rounded-md border border-white/20 px-3 font-semibold hover:border-cyan-200 disabled:opacity-40";
const input="block w-full min-w-0 rounded-md border border-white/20 bg-zinc-950 px-3 text-base min-h-11 mt-1";
const number=(v:number)=>v.toLocaleString("en-US",{maximumFractionDigits:4});
const total=(item:Weapon)=>weaponDps(item)?.total;
function costText(a:number,b:number,price:Price){
  const result=upgradeCost(a,b,price.amount);
  if(!result)return "Enter the cost of switching from A to B.";
  if(!result.gain)return "No total DPS gain. Check the individual damage types before deciding.";
  const value=result.value>0 && result.value<0.0001?"<0.0001":number(result.value);
  return value+" "+price.unit+" per extra DPS";
}

export function WeaponQuoteDate({price,now}:{price:Price;now:number}){
  const age=weaponQuoteAge(price,now);
  if(!age)return null;
  return <span className={"block text-sm "+(age.review?"font-semibold text-amber-200":"text-zinc-300")}>
    {age.days===null?"Quote date unknown":"Quote recorded · "+new Date(price.quotedAt!).toLocaleString()}
    {age.review && <span className="block">Recheck the price before buying.</span>}
  </span>;
}

function ShoppingTarget({price,invalid,add}:{price:Price;invalid:boolean;add:(name:string,price:Price)=>boolean}){
  const [label,setLabel]=useState("");
  return <form className="mt-4 border-t border-amber-200/20 pt-3" onSubmit={e=>{
    e.preventDefault();
    if(!invalid && nameId(label) && add(label.trim(),price))setLabel("");
  }}>
    <div className="flex flex-wrap items-end gap-2">
      <label className="min-w-0 flex-1 basis-48">Name for Weapon B
        <input className={input} maxLength={40} value={label} placeholder="Bossing crossbow"
          onChange={e=>setLabel(e.target.value)}/>
      </label>
      <button className={button+" text-cyan-100"} disabled={invalid || !nameId(label)}>Add B to shopping list</button>
    </div>
    <p className="mt-2 break-words text-xs leading-5 text-zinc-300">
      Shared list on this device · {invalid?"Check the net cost above.":price.amount.trim()?price.amount.trim()+" "+price.unit:"Unpriced"}.
      Save the comparison separately to restore both weapons.
    </p>
  </form>;
}

export function WeaponShelf({items,price,setPrice,restore,demo,shelf,setShelf,resume,now}:{
  now:number;
  shelf:Shelf;setShelf:(s:Shelf)=>void;
  resume:(entry:Comparison)=>boolean;
  demo:boolean;
  items:Weapon[];price:Price;setPrice:(p:Price)=>void;
  restore:(items:Weapon[],price:Price)=>void;
}){
  const list=useRef<ListActions>(null);
  const [name,setName]=useState("");
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const [a,b]=items.map(total);
  const duplicate=shelf.favorites.some(f=>nameId(f.name)===nameId(name));
  const full=shelf.favorites.length>=30;
  let message="",invalid=false;
  try {if(a && b)message=costText(a,b,price);}
  catch(e){message=(e as Error).message;invalid=true;}

  useEffect(()=>{
    function refresh(){
      try {setShelf(readShelf(localStorage.getItem(shelfKey)));setError("");}
      catch {setShelf({favorites:[],history:[]});setError("Cannot read saved weapons. Existing data was left untouched. You can still compare weapons.");}
    }
    function sync(e:StorageEvent){if(e.key===null || e.key===shelfKey){refresh();setNotice("");}}
    refresh();
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[setShelf]);
  function write(change:(s:Shelf)=>Shelf,feedback:string){
    try{
      setShelf(updateShelf(localStorage,change));
      setNotice(feedback);setError("");return true;
    }catch{
      setNotice("");setError("Could not update saved weapons. Check the name, available space and browser storage.");return false;
    }
  }
  function favorite(index:number){
    const entry={name:name.trim(),weapon:items[index]};
    if(write(s=>({...s,favorites:[entry,...s.favorites]}),"Saved "+entry.name+" in this browser."))setName("");
  }
  return <div className="mt-5 space-y-5">
    {a && b ? <section className="rounded-xl border border-amber-200/25 bg-amber-100/5 p-4">
      <h2 className="text-lg font-bold text-amber-100">Upgrade cost</h2>
      <p className="mt-1 text-zinc-300">Use the price of B minus any resale proceeds from A, in one currency. No live prices or exchange rates.</p>
      <div className="mt-3 grid items-end gap-3 sm:grid-cols-2">
        <label className="min-w-0">Net cost of B
          <input className={input} inputMode="decimal" placeholder="Optional" value={price.amount} maxLength={24}
            onChange={e=>setPrice(enteredPrice(price.unit,e.target.value))} aria-invalid={invalid}/>
        </label>
        <label>Currency
          <select className={input} value={price.unit} onChange={e=>setPrice({amount:"",unit:e.target.value as Price["unit"]})}>
            {currencies.map(c=><option key={c}>{c}</option>)}
          </select>
        </label>
      </div>
      <p className={"my-3 text-base font-bold "+(invalid?"text-amber-200":"text-cyan-100")} role="status">{message}</p>
      {!invalid && !demo && !!price.amount.trim() && <div className="mb-3 flex flex-wrap items-center gap-x-3 rounded-md border border-white/15 px-3 text-sm">
        <div className="py-2"><WeaponQuoteDate price={price} now={now}/></div>
        <button type="button" className="min-h-11 text-cyan-200 underline" onClick={()=>setPrice(enteredPrice(price.unit,price.amount))}>Confirm current price</button>
        <p className="w-full pb-2 text-xs text-zinc-300">Confirm only after checking the price. Save a new comparison to keep this date. Existing shopping targets stay unchanged.</p>
      </div>}
      <button className={button+" bg-amber-200 text-zinc-950"} disabled={invalid}
        onClick={()=>{if(write(s=>({...s,history:[{time:Date.now(),a:items[0],b:items[1],price},...s.history].slice(0,10)}),"Comparison saved in this browser.") && !demo)window.gtag?.("event","weapon_comparison_save",{tool:"weapon_dps"});}}>Save comparison</button>
      <span className="ml-2 text-xs text-zinc-300">Latest 10 saves</span>
      {!demo && <ShoppingTarget key={JSON.stringify(items[1])} price={price} invalid={invalid}
        add={(name,cost)=>list.current?.add(name,cost)??false}/>}
    </section>:null}
    <section className="rounded-xl border border-white/15 bg-zinc-900/60 p-4">
      <h2 className="text-lg font-bold">Favorite weapons · {shelf.favorites.length}/30</h2>
      <p className="my-2 text-zinc-300">Save weapon stats in this browser. Loading a weapon replaces the chosen slot and clears the price. Use a nickname without personal details.</p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 grow">Weapon nickname
          <input maxLength={40} value={name} onChange={e=>{setName(e.target.value);setNotice("");}} className={input} placeholder="Mapping bow"/>
        </label>
        {["A","B"].map((side,i)=><button key={side} className={button} disabled={!nameId(name)||duplicate||full||!total(items[i])}
          onClick={()=>favorite(i)}>Save {side}</button>)}
      </div>
      {duplicate && <p role="alert" className="mt-2 text-amber-200">That nickname is in use.</p>}
      {full && <p>Remove a favorite to make room.</p>}
      <p role="status" className="mt-2 break-words text-cyan-100">{notice}</p>
      {error && <p role="alert" className="text-amber-200">{error}</p>}
      <ul className="max-h-80 overflow-y-auto">{shelf.favorites.map(f=><li key={f.name} className="flex flex-wrap items-center gap-2 border-t border-white/10 py-2">
        <span className="min-w-0 grow break-words"><strong>{f.name}</strong> · {number(total(f.weapon)!)} DPS</span>
        {["A","B"].map((side,i)=><button className={button} key={side} aria-label={"Load "+f.name+" into "+side}
          onClick={()=>{restore(items.map((v,j)=>i===j?f.weapon:v),{unit:price.unit,amount:""});setNotice(f.name+" loaded into "+side+".");}}>Load {side}</button>)}
        <button className="min-h-11 underline" aria-label={"Delete favorite "+f.name} onClick={()=>{
          if(confirm("Delete "+f.name+" from favorites? Saved comparisons stay available."))
            write(s=>({...s,favorites:s.favorites.filter(v=>v.name!==f.name)}),"Favorite removed.");
        }}>Delete</button>
      </li>)}</ul>
    </section>
    {!!shelf.favorites.length && (a ?
      <WeaponRanking key={JSON.stringify(items[0])} base={items[0]} favorites={shelf.favorites} initialUnit={price.unit}
        addTarget={(name,cost)=>list.current?.add(name,cost)}
        choose={(f,cost)=>{
          restore([items[0],f.weapon],cost);
          setNotice(f.name+" loaded into B with the ranking quote.");
          const result=document.getElementById("weapon-result");
          result?.focus({preventScroll:true});
          result?.scrollIntoView({block:"start"});
        }}/> :
      <p className="rounded-md border border-cyan-200/25 p-3 text-cyan-100">Load or enter Weapon A to rank your favorites by damage and upgrade cost.</p>)}
    <UpgradeList ref={list}/>
    {!!shelf.history.length && <section>
      <h2 className="text-lg font-bold">Saved comparisons</h2>
      <ul className="max-h-96 overflow-y-auto">{shelf.history.map(h=>{
        const left=total(h.a)!,right=total(h.b)!;
        return <li key={h.time} className="flex flex-wrap items-center gap-2 border-b border-white/15 py-3">
          <div className="min-w-0 grow">
            <p className="text-xs text-zinc-400">Saved · {new Date(h.time).toLocaleString()}</p>
            <strong>{number(left)} → {number(right)} DPS</strong>
            {h.price.amount && <p className="text-zinc-300">{h.price.amount} {h.price.unit} · {costText(left,right,h.price)}</p>}
            <WeaponQuoteDate price={h.price} now={now}/>
          </div>
          <button className={button} onClick={()=>{if(resume(h))setNotice("Both weapons and the saved price restored.");}}>Restore both</button>
          <button className="min-h-11 underline" onClick={()=>{
            if(confirm("Delete this saved comparison?"))write(s=>({...s,history:s.history.filter(v=>v.time!==h.time)}),"Comparison deleted.");
          }}>Delete</button>
        </li>;
      })}</ul>
    </section>}
  </div>;
}
