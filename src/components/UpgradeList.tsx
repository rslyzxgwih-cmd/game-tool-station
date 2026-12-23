"use client";

import { GearBasket } from "./GearBasket";
import { GearExchange } from "./GearExchange";
import { QuoteHistory } from "./QuoteHistory";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { QuoteReview, ReviewTotals } from "./QuoteReview";
import { currencies, emptyPrice, nameId, priceNumber, type Price } from "@/lib/weaponShelf";
import { useQuoteClock } from "./useQuoteClock";
import { freshDrops, weaponTarget, shoppingRows, shoppingViews, itemCost, purchaseStats, buyStatus, dueQuotes, quoteStatus, recordQuote, listKey, nextUpgrade, upgradeQueue, priorities, readPlan, savePlan, totals, type Target, reviewedCount, type LastReview, type Plan } from "@/lib/upgradePlan";

const field="mt-1 block min-h-11 w-full min-w-0 rounded-md border border-white/20 bg-zinc-950 px-2 text-base";
const btn="min-h-11 rounded-md border border-white/20 px-3 font-semibold hover:border-amber-200";
const primary=btn+" bg-amber-200 text-zinc-950";
const fmt=(n:number)=>n.toLocaleString("en-US",{maximumFractionDigits:4});
const blank={...emptyPrice,name:"",bought:false};
type ListMessage=string|{reviewedAt:number};

function LastReviewPanel({review,justApplied,reopen,clear,requested,handled}:{
  requested:boolean;handled:()=>void;review:LastReview;justApplied:boolean;reopen:()=>void;clear:()=>void;
}){
  const [open,setOpen]=useState(justApplied);
  const button=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!requested)return;
    if(!open){setOpen(true);reopen();}
    button.current?.focus({preventScroll:true});
    button.current?.scrollIntoView({block:"start"});
    handled();
  },[requested,open,reopen,handled]);
  const count=reviewedCount(review);
  const date=new Date(review.at);
  return <section className="rounded-lg border border-cyan-200/25 bg-cyan-950/20 p-3">
    <button ref={button} className="scroll-mt-40 flex min-h-11 w-full flex-wrap items-center justify-between gap-2 text-left"
      aria-expanded={open} onClick={()=>{if(!open)reopen();setOpen(!open);}}>
      <span>
        <strong className="block text-cyan-100">Last price review · {count} {count===1?"price":"prices"}</strong>
        <time dateTime={date.toISOString()} className="text-xs text-zinc-300">{date.toLocaleString("en-US",{dateStyle:"medium",timeStyle:"medium"})}</time>
      </span>
      <span className="text-cyan-100 underline">{open?"Hide summary":"View summary"}</span>
    </button>
    {open && <div className="mt-2 space-y-2">
      <p className="text-xs text-zinc-300">Only prices reviewed at that time. Later list edits do not change these totals.</p>
      {review.impacts.map(row=><ReviewTotals key={row.unit} impact={row}/>)}
      <button className="min-h-11 text-xs text-zinc-300 underline" onClick={()=>{
        if(confirm("Clear this summary? Your gear, budgets and individual price histories will stay."))clear();
      }}>Clear review summary</button>
    </div>}
  </section>;
}
export type ListActions={personal:(destination:"shopping"|"quotes"|"summary")=>void;add:(name:string,price:Price)=>boolean};

function Budget({unit,plan,save}:{unit:Price["unit"];plan:Plan;save:(p:Plan,msg:string)=>boolean}){
  const [value,setValue]=useState(plan.budgets[unit]??"");
  const [invalid,setInvalid]=useState(false);
  const missingSpend=plan.items.some(i=>i.unit===unit && i.bought && !itemCost(i));
  const {spent,planned,unknown,balance}=totals(plan,unit);
  return <div className="min-w-0 rounded-lg border border-white/10 bg-black/25 p-3">
    <div className="flex items-end gap-2">
      <label className="min-w-0 grow font-semibold">{unit} budget
        <input className={field} data-budget-dirty={value!==(plan.budgets[unit]??"")} placeholder="No limit" inputMode="decimal" maxLength={24} value={value}
          onChange={e=>{setValue(e.target.value);setInvalid(false);}} aria-invalid={invalid}/>
      </label>
      <button className={btn} aria-label={"Set "+unit+" budget"} onClick={()=>{
        try{priceNumber(value);}catch{setInvalid(true);return;}
        save({...plan,budgets:{...plan.budgets,[unit]:value}},unit+" budget updated.");
      }}>Set</button>
    </div>
    {invalid && <p role="alert" className="text-amber-200">Use a positive number or zero, up to 4 decimals.</p>}
    <p className="mt-3 tabular-nums">{missingSpend?"Known spend":"Spent"} {fmt(spent)} · Planned {fmt(planned)}</p>
    <p className={balance!==null && balance<0?"text-amber-200":"text-cyan-100"}>
      {missingSpend?"Past purchase price missing":balance===null?"No budget set":
        (unknown?"Priced items only · ":"")+(balance<0?"Short by ":unknown?"Left ":"Left after plan ")+fmt(Math.abs(balance))}</p>
    {!!unknown && <p className="text-amber-200">{unknown} unpriced · excluded from totals</p>}
  </div>;
}

function BuyNote({item,now}:{item:Target;now:number}){
  const status=buyStatus(item,now);
  if(!status)return null;
  return <span className={status.met?"block text-xs font-bold text-amber-100":"block text-xs text-zinc-300"}>
    Buy at ≤ {fmt(status.limit)} {item.unit} · {status.met?"Target met":status.gap===null?"Check price":fmt(status.gap)+" above target"}
  </span>;
}

function PurchaseProgress({plan,done}:{plan:Plan;done:number}){
  if(!plan.items.length)return null;
  const difference=(n:number)=>n===0?"No net change":fmt(Math.abs(n))+(n>0?" saved":" extra");
  return <div className="space-y-2">
    <progress aria-label="Shopping progress" className="block h-2 w-full accent-cyan-200" value={done} max={plan.items.length}/>
    {done>0 && <details className="rounded-lg border border-white/15 bg-black/20 px-3">
      <summary className="cursor-pointer py-3 font-semibold text-cyan-100">Purchase summary · {Math.round(done/plan.items.length*100)}% bought</summary>
      <p className="text-xs leading-5 text-zinc-300">Current list only. Marking an item bought uses its listed cost. Edit the item to enter what you paid. Savings compare that cost with the oldest of up to six saved quotes. Extra costs reduce savings.</p>
      {purchaseStats(plan).map(({unit,count,spent,missing,net,comparisons})=>
        <section key={unit} className="my-3 border-t border-white/10 pt-2 tabular-nums">
          <div className="flex flex-wrap justify-between gap-1">
            <strong>{unit} · {count} bought</strong>
            <strong>{missing?"Known spend":"Spent"} {fmt(spent)}</strong>
          </div>
          {missing>0 && <p className="text-xs text-amber-200">{missing} missing purchase {missing===1?"cost":"costs"} · excluded from totals</p>}
          <p className={net<0?"text-amber-200":"text-cyan-100"}>{comparisons.length?difference(net):"No comparable prices"} · {comparisons.length} of {count} compared</p>
          <ul className="divide-y divide-white/10 text-xs text-zinc-300">
            {comparisons.map(row=><li key={row.name} className="flex flex-wrap justify-between gap-1 py-2">
              <span className="min-w-0 break-words">{row.name}</span>
              <span>{fmt(row.base)} → {fmt(row.cost)} · {difference(row.change)}</span>
            </li>)}
          </ul>
        </section>)}
    </details>}
  </div>;
}

function QuoteNote({item,now,showDrop}:{item:Target;now:number;showDrop:boolean}){
  const {days,delta,due}=quoteStatus(item,now);
  return <span className={due?"block text-xs text-amber-200":"block text-xs text-cyan-100"}>
    {showDrop && item.quotes?.[1] && <strong className="block tabular-nums">
      {fmt(Number(item.quotes[1].amount))} → {fmt(Number(item.amount))} {item.unit}
    </strong>}
    {days===null?"Date unknown":days===0?"Checked within 24h":"Checked "+days+"d ago"}
    {due && " · Recheck price"}
    {delta===null?"":delta===0?" · Unchanged":(delta>0?" · Up ":" · Down ")+fmt(Math.abs(delta))}
  </span>;
}

function PurchaseOrder({plan,now}:{plan:Plan;now:number}){
  const queues=currencies.map(unit=>({unit,...upgradeQueue(plan,unit,now)})).filter(q=>q.steps.length);
  if(!queues.some(q=>q.steps.length>1))return null;
  return <details className="rounded-lg border border-white/15 bg-black/20 px-3">
    <summary className="cursor-pointer py-3 font-bold text-cyan-100">Plan purchase order · {queues.reduce((n,q)=>n+q.steps.length,0)} remaining</summary>
    <p className="text-zinc-300">Each balance includes past purchases and every item above it in the same currency. Higher priorities come first. Within each tier, affordable target hits and saved lows come first. Estimates include items still waiting for a better or newer price.</p>
    {queues.map(({unit,steps,receipt})=><div key={unit} className="my-4">
      <h3 className="font-bold text-amber-100">{unit}</h3>
      {receipt && <p className="break-words text-amber-200">Add the purchase cost for {receipt.name} to check balances.</p>}
      <ol className="divide-y divide-white/10">
        {steps.map(({item,remaining,waiting,due},i)=><li key={item.name} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <div className="min-w-0 basis-48 grow break-words">
            <strong>{i+1}. {item.name}</strong>
            <p className="text-xs text-zinc-300">{item.priority??"Standard"} · {item.amount||"Unpriced"}{waiting?" · Above target":due && item.amount?" · Recheck price":""}</p>
          </div>
          <span className={remaining!==null && remaining>=0?"text-cyan-100":"text-amber-200"}>
            {remaining!==null?(remaining<0?"Short by ":"Left ")+fmt(Math.abs(remaining)):
              !item.amount?"Price needed":receipt?"Check past cost":!plan.budgets[unit]?"Set budget":"Earlier price missing"}
          </span>
        </li>)}
      </ol>
    </div>)}
  </details>;
}

export type ListOwner={name:string;plan?:Plan;temporary:boolean;save:(next:Plan)=>void};

export function UpgradeList({ref,owner}:{ref?:Ref<ListActions>;owner?:ListOwner}){
  const now=useQuoteClock();
  const [summaryRequested,setSummaryRequested]=useState(false);
  const [reviewBlocked,setReviewBlocked]=useState(false);
  const [review,setReview]=useState<{initial:Plan;onlyDue:boolean;openedAt:number}|null>(null);
  const [showPicks,setShowPicks]=useState(false);
  const [personal,setPersonal]=useState(!!owner);
  const [shared,setShared]=useState<Plan>(()=>readPlan(null));
  const [sharedError,setSharedError]=useState("");
  const plan=personal && owner ? owner.plan??readPlan(null) : shared;
  const [draft,setDraft]=useState<Target>(blank);
  const filters=useRef<HTMLDivElement>(null);
  const feedback=useRef<HTMLDivElement>(null);
  const rows=useRef<HTMLUListElement>(null);
  const [view,setView]=useState<typeof shoppingViews[number]>("All");
  const [editing,setEditing]=useState("");
  const [removing,setRemoving]=useState("");
  const [message,setMessage]=useState<ListMessage>("");
  const [error,setError]=useState("");
  const due=dueQuotes(plan,now).size;
  const picks=currencies.map(unit=>nextUpgrade(plan,unit,now)).filter(p=>p!==null);
  function track(event:"upgrade_review_reopen"|"upgrade_quotes_open"|"upgrade_quotes_apply"|"upgrade_suggest"|"upgrade_target_add"|"upgrade_pick_done",isPersonal=personal){
    window.gtag?.("event",event,{tool:owner?"support_gems":"weapon_dps",list_scope:isPersonal?"character":"shared"});
  }
  function openReview(initial:Plan,onlyDue:boolean,isPersonal=personal){
    setReviewBlocked(false);
    setReview({initial,onlyDue,openedAt:Date.now()});
    track("upgrade_quotes_open",isPersonal);
  }
  function edit(item:Target){
    setEditing(item.name);setDraft({...item,amount:itemCost(item)});setError("");setMessage("Editing "+item.name);
    document.querySelector<HTMLInputElement>("#upgrade-editor input")?.focus();
  }
  function toggle(item:Target){
    if(editing===item.name){setError("Save or cancel your edit before changing purchase status.");return;}
    const selected=showPicks && picks.some(p=>p.kind==="ready" && p.item===item);
    if(!save({...plan,items:plan.items.map(i=>i===item?{...i,bought:!i.bought}:i)},item.bought?"Back on your list.":"Marked as bought."))return;
    if(selected)track("upgrade_pick_done");
  }
  function reset(){setEditing("");setDraft(blank);}
  useEffect(()=>{
    function load(event?:StorageEvent){
      if(event && event.key!==listKey && event.key!==null)return;
      try{
        setShared(readPlan(localStorage.getItem(listKey)));setSharedError("");
        if(event && !personal){setError("");reset();setRemoving("");setMessage("List updated in another tab. Recheck before editing.");}
      }catch{setSharedError("Cannot read the shared list. Saved data was left untouched.");}
    }
    load();window.addEventListener("storage",load);
    return ()=>window.removeEventListener("storage",load);
  },[personal]);
  function save(next:Plan,msg:ListMessage){
    try{
      if(personal && owner)owner.save(readPlan(JSON.stringify(next)));
      else setShared(savePlan(localStorage,plan,next));
      if(next.items.every(i=>i.bought))setShowPicks(false);
      setReviewBlocked(false);setMessage(msg);setRemoving("");setError("");return true;
    }catch{setError("Could not save. Reload to check for changes or check browser storage.");return false;}
  }
  function submit(target:Target,original="",manual=false){
    if(!nameId(target.name)){setError("Enter an item name.");return;}
    if(plan.items.some(i=>i.name!==original && nameId(i.name)===nameId(target.name))){
      setError("Already on your list. Edit the existing item or choose another name.");return;
    }
    if(!original && plan.items.length>=50){setError("List full. Remove an item first.");return;}
    try{priceNumber(target.amount);}catch{setError("Enter a non-negative cost with up to 9 whole digits and 4 decimals.");return;}
    try{priceNumber(target.buyAt??"");}catch{setError("Enter a non-negative buy target with up to 9 whole digits and 4 decimals, or leave it blank.");return;}
    if(manual)target=recordQuote(plan.items.find(i=>i.name===original),target,Date.now());
    const items=original?plan.items.map(i=>i.name===original?target:i):[target,...plan.items];
    const ok=save({...plan,items},target.name+(original?" updated.":" added to your list."));
    if(ok)setView("All");
    if(ok && !original)track("upgrade_target_add");
    return ok;
  }
  useImperativeHandle(ref,()=>({personal(destination){
    if(!owner || (personal && destination==="shopping"))return;
    if(editing || (!personal && (draft.name || draft.amount || draft.buyAt || draft.priority || removing)) ||
        document.querySelector("#upgrade-list [data-budget-dirty=true]")){
      setError("");
      setReviewBlocked(true);
      return;
    }
    setReviewBlocked(false);
    if(!personal){
      reset();setView("All");setShowPicks(false);setRemoving("");setMessage("");setError("");setPersonal(true);
    }
    if(destination==="summary" && owner.plan?.lastReview)setSummaryRequested(true);
    if(destination==="quotes"){
      if(owner.plan && dueQuotes(owner.plan,Date.now()).size)openReview(owner.plan,true,true);
      else setMessage("No prices need review for this character.");
    }
  },add(name,price){
    const added=submit(weaponTarget(name,price));
    // 等筛选器和新行渲染完成，再定位提示和列表首项。
    requestAnimationFrame(()=>{
      if(added && rows.current)rows.current.scrollTop=0;
      feedback.current?.focus({preventScroll:true});
      feedback.current?.scrollIntoView({block:"start"});
    });
    return !!added;
  }}));
  const drops=freshDrops(plan,now);
  const visibleRows=shoppingRows(plan,view,now);
  const needsTargetCheck=view==="Target met"?plan.items.filter(item=>buyStatus(item,now)?.gap===null).length:0;
  const done=plan.items.filter(i=>i.bought).length;
  return <section id="upgrade-list" tabIndex={-1} className="scroll-mt-40 my-5 space-y-4 rounded-xl border border-amber-200/25 bg-zinc-900/70 p-4 text-sm text-zinc-100">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl font-bold">Gear shopping list</h2>
      <span className="rounded-full bg-cyan-200/10 px-3 py-1 font-semibold text-cyan-100">{done} of {plan.items.length} bought</span>
    </div>
    {reviewBlocked && <div className="flex items-center gap-2 rounded border border-amber-200/40 p-2 text-amber-100" role="alert">
      <p>Finish or cancel list edits and set any changed budgets, then try the dashboard shortcut again.</p>
      <button className={btn} onClick={()=>setReviewBlocked(false)}>Dismiss</button>
    </div>}
    {owner?<div className="space-y-2">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Shopping list scope">
        {[true,false].map(isOwn=><button key={String(isOwn)} aria-pressed={personal===isOwn}
          className={(personal===isOwn?primary:btn)+" min-w-0 break-words"}
          onClick={()=>{if(personal!==isOwn){setReviewBlocked(false);reset();setView("All");setShowPicks(false);setRemoving("");setMessage("");setError("");setPersonal(isOwn);}}}>
          {isOwn?owner.name:"Shared · all characters"}</button>)}
      </div>
      {personal && owner.temporary && <p role="alert" className="text-amber-200">Temporary changes only. Export this character before leaving.</p>}
      <p className="text-zinc-300">{personal?"Saved with this character, including exports. Copy a shared target to start tracking it here separately.":"Shared with the weapon calculator. Each character has a separate budget and purchase history."}</p>
      {personal && !!shared.items.length && !sharedError && <details className="rounded-lg border border-white/15 px-3">
        <summary className="cursor-pointer py-3 text-cyan-100">Copy from shared list · {shared.items.length}</summary>
        <p className="text-zinc-400">Copies the name and price as an unbought target. Shared items stay unchanged.</p>
        <ul className="max-h-64 overflow-y-auto">{shared.items.map(item=>{
          const exists=plan.items.some(i=>nameId(i.name)===nameId(item.name));
          return <li key={item.name} className="flex flex-wrap items-center gap-2 py-2">
            <span className="min-w-0 flex-1 basis-36 break-words">{item.name} · {itemCost(item)||"Unpriced"} {item.unit}</span>
            <button className={btn+" disabled:opacity-50"} disabled={exists} aria-label={"Copy "+item.name+" to character"}
              onClick={()=>submit({name:item.name,amount:itemCost(item),unit:item.unit,bought:false})}>{exists?"Already listed":"Copy target"}</button>
          </li>;
        })}</ul>
      </details>}
    </div>:<p className="text-zinc-300">Shared list · <a className="text-cyan-200 underline" href="/tools/support-gems">Open character planner</a> to copy targets into a personal shopping list.</p>}
    {sharedError && <p role="alert" className="text-amber-200">{sharedError}</p>}
    <p className="text-zinc-300">Track up to 50 gear upgrades in this browser. Set a total budget for each currency. Use net costs and count each resale only once. Edit the price when you buy.</p>
    <div className="grid gap-3 lg:grid-cols-3">
      {currencies.map(unit=><Budget key={String(personal)+unit+plan.budgets[unit]} unit={unit} plan={plan} save={save}/>)}
    </div>
    {drops.length>0 && <aside className="rounded-lg border border-emerald-200/25 bg-emerald-950/25 p-3">
      <h3 className="font-semibold text-emerald-100">{drops.length} recent price {drops.length===1?"drop":"drops"}</h3>
      <p className="text-xs text-zinc-300">Your latest quotes under 7 days old compared with the previous entry. No live market tracking.</p>
      <ul className="my-2 space-y-1">
        {drops.slice(0,3).map(item=><li key={item.name} className="break-words tabular-nums">
          <strong>{item.name}</strong> · {item.quotes![1].amount} → {item.amount} {item.unit}
        </li>)}
      </ul>
      <button type="button" className="min-h-11 text-emerald-100 underline" onClick={()=>{
        setRemoving("");setView("Price drops");filters.current?.focus();
      }}>View all price drops, including older quotes →</button>
    </aside>}
    <GearBasket key={personal?"personal:"+owner?.name:"shared"} plan={plan} now={now}/>
    <GearExchange plan={plan} now={now} />
    <PurchaseProgress key={"progress-"+personal} plan={plan} done={done}/>
    {!!picks.length && <div>
      <button className={btn+" w-full text-cyan-100 disabled:opacity-60"} disabled={!!editing || (!personal && !!sharedError)}
        onClick={()=>openReview(plan,false)}>Review prices · {plan.items.length-done} pending</button>
      {due>0 && <p className="mt-2 text-xs text-amber-200">{due} to review · Missing price, unknown date or at least 7 days old</p>}
      {editing && <p className="mt-1 text-zinc-300">Save or cancel your edit before reviewing prices.</p>}
    </div>}
    {plan.lastReview && <LastReviewPanel key={String(personal)+":"+plan.lastReview.at}
      requested={personal && summaryRequested} handled={()=>setSummaryRequested(false)}
      review={plan.lastReview} justApplied={typeof message!=="string" && message.reviewedAt===plan.lastReview.at}
      reopen={()=>track("upgrade_review_reopen")}
      clear={()=>save({...plan,lastReview:undefined},"Review summary cleared.")}/>}
    {!error && typeof message!=="string" && <p className="sr-only" role="status">Price review applied.</p>}
    {review && <QuoteReview {...review} current={plan} close={()=>setReview(null)}
      apply={next=>{
        if(!next.lastReview || !save(next,{reviewedAt:next.lastReview.at}))return false;
        track("upgrade_quotes_apply");
        return true;
      }} />}
    {picks.length>0 && <section className="rounded-lg border border-cyan-200/25 bg-cyan-950/20 p-3">
      <button className={btn+" text-cyan-100"} aria-expanded={showPicks} onClick={()=>{
        if(!showPicks)track("upgrade_suggest");
        setShowPicks(!showPicks);
      }}>{showPicks?"Hide recommendations":"What should I upgrade next?"}</button>
      {showPicks && <>
        <p className="my-3 text-zinc-300">One next step per currency. Essential comes first, then Standard, then Optional. Within each tier, affordable items meeting your target come first, then those at a low among your last six quotes. Lower cost breaks ties. Check live prices before buying.</p>
        <ul aria-live="polite" className="divide-y divide-white/10">
          {picks.map(p=><li key={p.item.unit} className="flex flex-wrap items-center gap-3 py-3">
            <div className="min-w-0 flex-1 basis-52">
              <p className="text-xs font-bold uppercase tracking-wide text-zinc-300">{p.item.unit} · {p.item.priority??"Standard"}</p>
              <strong className="break-words text-lg">{p.item.name}</strong>
              <p className={p.kind==="ready"?"text-cyan-100":"text-amber-200"}>
                {p.kind==="receipt"?"Enter the cost of this past purchase to check your balance.":
                 p.kind==="quote"?"Get a price for this priority tier first.":
                 p.kind==="refresh"?"Confirm the saved price before buying. It is undated or due for review.":
                 p.kind==="wait"?"Wait for "+p.item.buyAt+" or less · "+fmt(p.gap)+" above target.":
                 p.kind==="budget"?"Set a budget above to check whether you can afford this.":
                 p.kind==="save"?"Save "+fmt(-p.remaining)+" more for this target.":
                 (p.reason==="target"?"Target met · ":p.reason==="low"?"At saved low · ":"Lowest eligible cost · ")+"Fits your budget · "+p.item.amount+" now · "+fmt(p.remaining)+" left after purchase."}
              </p>
            </div>
            {p.kind==="ready" && <button className={primary} aria-label={"Mark "+p.item.name+" bought"} onClick={()=>toggle(p.item)}>Mark bought</button>}
            {p.kind==="refresh" || p.kind==="quote" || p.kind==="wait"?
              <button className={btn} disabled={!!editing || (!personal && !!sharedError)} onClick={()=>openReview(plan,p.kind!=="wait")}>Review prices</button>:
              <button className={btn} disabled={!!editing} aria-label={"Review "+p.item.name} onClick={()=>edit(p.item)}>Review</button>}
          </li>)}
        </ul>
      </>}
    </section>}
    <PurchaseOrder key={"order-"+personal} plan={plan} now={now} />
    {editing && draft.bought && draft.quotes && <p className="text-cyan-100">Editing the paid cost keeps your quote history. Unchecking bought restores the last quote and removes the paid cost. Changing name or currency resets history.</p>}
    {editing && !draft.bought && draft.quotes && <p className="text-amber-200">Changing this target’s name or currency, or clearing its cost, resets its price history.</p>}
    <p className="text-xs text-zinc-300">Set an optional buy target for this item. Only manual quotes under 7 days old trigger a reminder here. Clear the target to turn it off. Changing currency clears both prices.</p>
    <div id="upgrade-editor" className="grid items-end gap-2 sm:grid-cols-2 lg:grid-cols-3">
      <label className="min-w-0">Gear target
        <input className={field} maxLength={60} placeholder="Boots · 30% movement speed" value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/>
      </label>
      <label className="min-w-0">{draft.bought?"Net cost paid":"Net upgrade cost"}
        <input className={field} inputMode="decimal" maxLength={24} placeholder="Unknown" value={draft.amount} onChange={e=>setDraft({...draft,amount:e.target.value})}/>
      </label>
      <label className="min-w-0">Buy at or below
        <input className={field} inputMode="decimal" maxLength={24} placeholder={"Optional · "+draft.unit} value={draft.buyAt??""} onChange={e=>setDraft({...draft,buyAt:e.target.value})}/>
      </label>
      <label>Target currency
        <select className={field} value={draft.unit} onChange={e=>setDraft({...draft,unit:e.target.value as Price["unit"],amount:"",buyAt:""})}>
          {currencies.map(c=><option key={c}>{c}</option>)}
        </select>
      </label>
      <label>Priority
        <select className={field} value={draft.priority??"Standard"} onChange={e=>setDraft({...draft,priority:e.target.value as Target["priority"]})}>
          {priorities.map(p=><option key={p}>{p}</option>)}
        </select>
      </label>
      <div className="flex gap-2">
        <button className={primary} onClick={()=>{if(submit(draft,editing,true))reset();}}>{editing?"Save changes":"Add target"}</button>
        {editing && <button className={btn} onClick={reset}>Cancel</button>}
      </div>
    </div>
    <div ref={feedback} tabIndex={-1} className="scroll-mt-48 break-words rounded-md focus-visible:ring-2 focus-visible:ring-cyan-200">
      <p role="status" className="text-cyan-100">{!error && typeof message==="string"?message:""}</p>
      {error && <p role="alert" className="text-amber-200">{error}</p>}
    </div>
    {!!plan.items.length && <div ref={filters} tabIndex={-1} role="group" aria-label="Filter shopping list" className="scroll-mt-40 space-y-2">
      <div className="flex flex-wrap gap-2">
        {shoppingViews.map(mode=><button type="button" key={mode} aria-pressed={mode===view}
          className={mode===view?primary:btn} onClick={()=>{setRemoving("");setView(mode);}}>
          {mode} · {shoppingRows(plan,mode,now).length}
        </button>)}
      </div>
      <p role="status" className="text-zinc-300">{visibleRows.length ? "Showing "+visibleRows.length+" of "+plan.items.length : "No matching targets. Select All to see the full list."}
        {" "}{view==="Affordable"
          ?"Each item fits separately after purchases in the same currency. Set a budget, fill missing purchase costs and use quotes under 7 days old. Buy targets are ignored."
          :view==="Target met"
          ?"Pending items at or below your buy price, using quotes less than 7 days old. Check your remaining budget separately."
          :view==="Price drops"
          ?"Pending targets where your latest quote is lower than the previous one. Recheck older prices before buying."
          :"Unpriced includes pending targets without a quote."} Budgets cover the full list.</p>
      {needsTargetCheck>0 && <p className="text-sm text-amber-200">
        {needsTargetCheck} {needsTargetCheck===1?"target needs":"targets need"} a fresh quote.
        <button type="button" className="block min-h-11 text-cyan-200 underline disabled:opacity-60"
          disabled={!!editing || (!personal && !!sharedError)} onClick={()=>openReview(plan,true)}>Review all due prices</button>
      </p>}
    </div>}
    <ul ref={rows} key={view} className="max-h-96 divide-y divide-white/10 overflow-y-auto">
      {visibleRows.map(item=><li key={item.name} className="flex flex-wrap items-center gap-2 py-2">
        <label className="flex min-h-11 min-w-0 flex-1 basis-48 items-center gap-3">
          <input type="checkbox" className="size-5 shrink-0" aria-label={"Bought "+item.name} checked={item.bought}
            onChange={()=>toggle(item)}/>
          <span className="min-w-0 break-words"><strong className={item.bought?"text-zinc-400 line-through":""}>{item.name}</strong>
            <span className="block text-zinc-300">{item.bought?"Paid · ":""}{itemCost(item)||"Unpriced"} · {item.unit} · {item.priority??"Standard"}</span>
            <BuyNote item={item} now={now}/>
            {!item.bought && item.amount && <QuoteNote item={item} now={now} showDrop={view==="Price drops"}/>}
          </span>
        </label>
        <button className={btn} aria-label={"Edit "+item.name} onClick={()=>edit(item)}>Edit</button>
        {removing===item.name?<><button className={btn} onClick={()=>setRemoving("")}>Keep</button>
          <button className={btn+" text-amber-200"} onClick={()=>{
            if(save({...plan,items:plan.items.filter(i=>i!==item)},"Target removed.") && editing===item.name)reset();
          }}>Confirm removal</button></>:<button className={btn} aria-label={"Remove "+item.name} onClick={()=>setRemoving(item.name)}>Remove</button>}
        {(item.quotes?.length??0)>1 && <QuoteHistory now={now} key={String(personal)+":"+JSON.stringify(item.quotes)} item={item}/>}
      </li>)}
    </ul>
  </section>;
}
