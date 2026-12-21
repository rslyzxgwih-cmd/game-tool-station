import { useEffect, useRef, useState } from "react";
import { currencies } from "@/lib/weaponShelf";
import { reviewPrices, upgradeQueue, type Plan } from "@/lib/upgradePlan";

const fmt=(n:number)=>Math.abs(n).toLocaleString("en-US",{maximumFractionDigits:4});

export function QuoteReview({initial,current,close,apply}:{
  initial:Plan; current:Plan; close:()=>void; apply:(plan:Plan,count:number)=>boolean;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [drafts,setDrafts]=useState(new Map<string,string>());
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const element=dialog.current!;
    element.showModal();
    return ()=>element.close();
  },[]);
  const stale=JSON.stringify(initial)!==JSON.stringify(current);
  const {preview,invalid,changes}=reviewPrices(initial,drafts);
  const blocked=stale || !preview || !changes.size || failed;
  return <dialog ref={dialog} onCancel={close} aria-labelledby="quote-review-title"
    className="m-auto w-[calc(100%-1.5rem)] max-w-xl rounded-xl border border-cyan-200/25 bg-zinc-950 text-sm text-zinc-100 shadow-xl backdrop:bg-black/80">
    <div className="flex max-h-[85dvh] flex-col">
      <div className="border-b border-white/10 p-4">
        <h3 id="quote-review-title" className="text-lg font-bold text-cyan-100">Review pending prices</h3>
        <p className="mt-1 text-zinc-300">Enter current net costs manually. Preview uses saved budgets. Past purchases stay unchanged.</p>
      </div>
      <div className="min-h-0 overflow-y-auto px-4">
        {currencies.map(unit=>{
          const original=upgradeQueue(initial,unit).steps;
          if(!original.length)return null;
          const queue=preview && upgradeQueue(preview,unit);
          const last=queue?.steps.at(-1)?.remaining;
          return <section key={unit} className="py-4">
            <h4 className="font-bold text-amber-100">{unit}</h4>
            {original.map(({item})=>{
              const diff=changes.get(item.name);
              return <label key={item.name} className="grid grid-cols-[minmax(0,1fr)_7rem] items-center gap-2 border-b border-white/10 py-3">
                <span className="min-w-0 break-words">
                  <strong>{item.name}</strong>
                  <span className="block text-xs text-zinc-300">{item.priority??"Standard"} · {item.amount?"Was "+item.amount:"Unpriced"}</span>
                  {diff!==undefined && <span className={diff===null || diff<0?"text-cyan-200":"text-amber-200"}>
                    {diff===null?"New quote":(diff<0?"Down ":"Up ")+fmt(diff)}
                  </span>}
                </span>
                <input inputMode="decimal" maxLength={24} aria-label={"New cost for "+item.name+" in "+unit}
                  className="min-h-11 w-full rounded-md border border-white/30 bg-zinc-900 px-2 text-base aria-invalid:border-amber-300"
                  aria-invalid={invalid.has(item.name)} placeholder="Unknown" value={drafts.get(item.name)??item.amount}
                  onChange={e=>setDrafts(new Map(drafts).set(item.name,e.target.value))}/>
                {invalid.has(item.name) && <span className="col-span-full text-amber-200">Enter zero or a positive cost with up to 9 whole digits and 4 decimals.</span>}
              </label>;
            })}
            {queue && <div className="mt-3 break-words rounded-lg bg-cyan-950/40 p-3">
              <p className="font-bold">Preview · {unit}</p>
              <p className="mt-1 text-zinc-300">{queue.steps.map(s=>s.item.name).join(" → ")}</p>
              <p className="mt-1 text-cyan-100">{last!=null?
                (last<0?"Short by ":"Left after plan ")+fmt(last):queue.receipt?"Past purchase cost missing":
                !initial.budgets[unit]?"No budget set":"Pending prices missing"}</p>
            </div>}
          </section>;
        })}
      </div>
      <div className="border-t border-white/15 p-4">
        {(stale || failed) && <p role="alert" className="mb-2 text-amber-200">{stale?
          "This list changed. Cancel and reopen to review current prices.":"Could not apply prices. Recheck your saved list and browser storage."}</p>}
        {!!invalid.size && <p role="alert" className="mb-2 text-amber-200">Correct {invalid.size} invalid {invalid.size===1?"price":"prices"} to preview changes.</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button className="min-h-11 rounded-md px-4 underline" onClick={close}>Cancel</button>
          <button className="min-h-11 rounded-md bg-amber-200 px-4 font-bold text-zinc-950 disabled:opacity-50"
            disabled={blocked} onClick={()=>{
              if(!preview || blocked)return;
              if(apply(preview,changes.size))close();
              else setFailed(true);
            }}>Apply {changes.size} {changes.size===1?"price":"prices"}</button>
        </div>
      </div>
    </div>
  </dialog>;
}
