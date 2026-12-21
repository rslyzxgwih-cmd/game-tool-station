import { useEffect, useRef, useState } from "react";
import { currencies } from "@/lib/weaponShelf";
import { dueQuotes, quoteStatus, quoteLimit, reviewPrices, upgradeQueue, type QuoteImpact, type Plan } from "@/lib/upgradePlan";

const fmt=(n:number)=>Math.abs(n).toLocaleString("en-US",{maximumFractionDigits:4});

export function ReviewTotals({impact}:{impact:QuoteImpact}){
  const {unit,lower,higher,same,added,newCost,before,after,delta}=impact;
  const counts=[lower && lower+" lower",higher && higher+" higher",same && same+" unchanged"].filter(Boolean);
  return <div className="min-w-0 break-words rounded-lg border border-white/15 bg-zinc-950/60 p-3 tabular-nums">
    <div className="flex flex-wrap items-baseline justify-between gap-1">
      <strong className="text-white">{unit}</strong>
      {!!counts.length && <strong className={delta>0?"text-amber-200":"text-cyan-100"}>
        {delta===0?"No net change":fmt(delta)+(delta<0?" less":" more")}
      </strong>}
    </div>
    {!!counts.length && <>
      <p className="mt-1 text-zinc-200">Reviewed costs · {fmt(before)} → {fmt(after)}</p>
      <p className="text-xs text-zinc-300">{counts.join(" · ")}</p>
    </>}
    {added>0 && <p className="mt-1 text-zinc-200">{added} first {added===1?"quote":"quotes"} · {fmt(newCost)} total
      <span className="block text-xs text-zinc-400">Included in the plan. Excluded from price changes.</span>
    </p>}
  </div>;
}

export function QuoteReview({initial,current,close,apply,onlyDue,openedAt}:{
  onlyDue:boolean; openedAt:number;
  initial:Plan; current:Plan; close:()=>void; apply:(plan:Plan,count:number,impacts:QuoteImpact[])=>boolean;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [drafts,setDrafts]=useState(new Map<string,string>());
  const [confirmed,setConfirmed]=useState(new Set<string>());
  // 固定打开时的范围，避免编辑期间跨过时间边界导致行跳动。
  const due=dueQuotes(initial,openedAt);
  const [filtered,setFiltered]=useState(onlyDue && due.size>0);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const element=dialog.current!;
    element.showModal();
    return ()=>element.close();
  },[]);
  const stale=JSON.stringify(initial)!==JSON.stringify(current);
  const {preview,invalid,changes,impacts}=reviewPrices(initial,drafts,confirmed);
  const extra=filtered && [...changes.keys(),...invalid].some(name=>!due.has(name));
  const blocked=stale || !preview || !changes.size || failed;
  return <dialog ref={dialog} onCancel={close} aria-labelledby="quote-review-title"
    className="m-auto w-[calc(100%-1.5rem)] max-w-xl rounded-xl border border-cyan-200/25 bg-zinc-950 text-sm text-zinc-100 shadow-xl backdrop:bg-black/80">
    <div className="flex max-h-[85dvh] flex-col">
      <div className="border-b border-white/10 p-4">
        <h3 id="quote-review-title" className="text-lg font-bold text-cyan-100">Review pending prices</h3>
        <p className="mt-1 text-zinc-300">Enter net costs or confirm unchanged prices. Keeps the last {quoteLimit} entries per item. No live market feed.</p>
        <label className="mt-1 flex min-h-11 cursor-pointer items-center gap-2 text-cyan-100">
          <input type="checkbox" className="size-5 accent-amber-200" checked={filtered}
            onChange={e=>setFiltered(e.target.checked)} disabled={!due.size}/>
          Only due for review ({due.size})
        </label>
        {filtered && <p className="text-xs text-zinc-300">Missing or undated prices and quotes at least 7 days old. Previews include all targets in each currency.</p>}
        {extra && <p role="status" className="text-xs text-amber-200">Also showing your other unsaved edits.</p>}
      </div>
      <div className="min-h-0 overflow-y-auto px-4">
        {currencies.map(unit=>{
          const original=upgradeQueue(initial,unit).steps.filter(({item})=>
            !filtered || due.has(item.name) || changes.has(item.name) || invalid.has(item.name));
          if(!original.length)return null;
          const impact=impacts.find(row=>row.unit===unit);
          const queue=preview && upgradeQueue(preview,unit);
          const last=queue?.steps.at(-1)?.remaining;
          return <section key={unit} className="py-4">
            <h4 className="font-bold text-amber-100">{unit}</h4>
            {original.map(({item})=>{
              const diff=changes.get(item.name);
              const status=quoteStatus(item,openedAt);
              return <div key={item.name} className="border-b border-white/10 py-3">
              <label className="grid grid-cols-[minmax(0,1fr)_7rem] items-center gap-2">
                <span className="min-w-0 break-words">
                  <strong>{item.name}</strong>
                  <span className="block text-xs text-zinc-300">{item.priority??"Standard"} · {item.amount?"Was "+item.amount:"Unpriced"}</span>
                  <span className="block text-xs text-zinc-300">{!item.amount?"Needs a quote":status.days===null?"Date unknown":status.days===0?"Checked within 24h":"Checked "+status.days+"d ago"}{status.due && " · Due"}</span>
                  {diff!==undefined && <span className={diff===null || diff<0?"text-cyan-200":"text-amber-200"}>
                    {diff===null?"New quote":diff===0?"Confirmed":(diff<0?"Down ":"Up ")+fmt(diff)}
                  </span>}
                </span>
                <input inputMode="decimal" maxLength={24} aria-label={"New cost for "+item.name+" in "+unit}
                  className="min-h-11 w-full rounded-md border border-white/30 bg-zinc-900 px-2 text-base aria-invalid:border-amber-300"
                  aria-invalid={invalid.has(item.name)} placeholder="Unknown" value={drafts.get(item.name)??item.amount}
                  onChange={e=>{
                    setDrafts(new Map(drafts).set(item.name,e.target.value));
                    const next=new Set(confirmed);
                    next.delete(item.name);
                    setConfirmed(next);
                  }}/>
                {invalid.has(item.name) && <span className="col-span-full text-amber-200">Enter zero or a positive cost with up to 9 whole digits and 4 decimals.</span>}
              </label>
              {item.amount && !invalid.has(item.name) && (diff===undefined || diff===0) &&
                <label className="flex min-h-11 cursor-pointer items-center gap-2">
                  <input className="size-5 accent-amber-200" type="checkbox" aria-label={"Confirm unchanged price for "+item.name}
                    checked={confirmed.has(item.name)} onChange={e=>{
                      const next=new Set(confirmed);
                      if(e.target.checked)next.add(item.name);
                      else next.delete(item.name);
                      setConfirmed(next);
                    }}/>
                  Checked · Same price
                </label>}
              {item.quotes && <details>
                <summary className="cursor-pointer py-3 text-cyan-100">Price history · {item.quotes.length}</summary>
                <ol>{item.quotes.map((q,i)=><li key={i} className="flex flex-wrap justify-between gap-1 py-1 tabular-nums">
                  <span>{q.at===null?"Date unknown":new Date(q.at).toLocaleString("en-US",{dateStyle:"medium",timeStyle:"medium"})}</span>
                  <strong>{q.amount}</strong>
                </li>)}</ol>
              </details>}
              </div>;
            })}
            {impact && !stale && <div className="mt-3" aria-live="polite"><ReviewTotals impact={impact}/></div>}
            {queue && !stale && <div className="mt-3 break-words rounded-lg bg-cyan-950/40 p-3">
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
              const saved=reviewPrices(initial,drafts,confirmed);
              if(saved.preview && apply(saved.preview,saved.changes.size,saved.impacts))close();
              else setFailed(true);
            }}>Apply {changes.size} {changes.size===1?"price":"prices"}</button>
        </div>
      </div>
    </div>
  </dialog>;
}
