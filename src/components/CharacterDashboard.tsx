import { useQuoteClock } from "./useQuoteClock";
import type { Character } from "@/lib/characters";
import type { Entry } from "@/lib/planner";
import { dashboardData, type Destination } from "@/lib/dashboard";

const fmt=(n:number)=>Math.abs(n).toLocaleString("en-US",{maximumFractionDigits:4});
const countLabel=(n:number,label:string)=>n+" "+label+(n===1?"":"s");
const balance=(n:number)=>n<0?"Short "+fmt(n):fmt(n)+" left";

export function CharacterDashboard({character,index,jump}:{
  character:Character;index:Map<string,Entry>;jump:(key:Destination)=>void;
}){
  const now=useQuoteClock();
  const d=dashboardData(character,index,now);
  function go(key:Destination){
    jump(key);
    window.gtag?.("event","character_dashboard_open",{tool:"support_gems",destination:key});
  }
  function shortcut(key:Destination,title:string,count:string,detail:string,highlight=false){
    return <button onClick={()=>go(key)} className={"min-w-0 rounded-lg border p-2 text-left sm:p-3 last:col-span-2 lg:last:col-span-1 transition hover:border-cyan-200 focus-visible:outline-cyan-200 "+
      (highlight?"border-amber-200/50 bg-amber-100/10":"border-white/15 bg-black/25")}>
      <span className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold text-zinc-300">{title}<span aria-hidden="true">↗</span></span>
      <strong className={"mt-0.5 block break-words text-sm sm:text-base tabular-nums "+(highlight?"text-amber-100":"text-cyan-100")}>{count}</strong>
      <span className="mt-0.5 line-clamp-2 break-words text-xs leading-4 text-zinc-300">{detail}</span>
    </button>;
  }
  return <section id="character-overview" tabIndex={-1} aria-label="Character dashboard" className="scroll-mt-48 mt-4 space-y-3 border-t border-white/10 pt-4 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-bold text-white">Character dashboard</h2>
      <span className="min-w-0 break-words text-xs text-zinc-300">{character.name} · Level {character.level}</span>
    </div>
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
      {shortcut("goals","Leveling",character.goals.length?d.done+"/"+countLabel(character.goals.length,"goal"):"Add goals",
        d.next??(character.goals.length?"All goals complete":"Plan your next milestone"))}
      {shortcut("skills","Skill checklist",character.plans.length?character.plans.length+" saved":"Find a skill",
        [d.groups?countLabel(d.missing,"missing support"):"Explore support gems",d.nextLevel?"Next skill level "+d.nextLevel:""].filter(Boolean).join(" · "))}
      {shortcut(d.records?"history":"gear","Gear upgrades",d.records?countLabel(d.records,"saved plan"):countLabel(d.sets,"loadout"),
        d.resume?(d.resume.pinned?"Pinned · ":"Latest · ")+d.resume.title:d.records?"Review changed loadouts":d.sets>1?"Compare alternatives":"Check a gear swap")}
      {shortcut("shopping","Personal shopping",d.items?d.bought+"/"+d.items+" bought":"Add gear",
        d.items?d.items===d.bought?"All targets bought":(d.items-d.bought)+" still planned":"Set a currency budget")}
      {shortcut(d.watchCount?"targets":"gear","Price targets",d.watchCount?d.met+"/"+d.watchCount+" met":"Track a price",
        d.firstHit?"Saved quote · "+d.firstHit:d.unverified?d.unverified+" to verify":d.watchCount?"Above target":"Rank two saved loadouts",d.met>0)}
    </div>
    {d.dueCount>0 && <button onClick={()=>go("quotes")}
      className="flex min-h-11 w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200/40 bg-amber-200/10 p-3 text-left text-amber-100 hover:border-amber-200">
      <strong>{countLabel(d.dueCount,"price")} to review</strong>
      <span className="text-xs">Review now →</span>
    </button>}
    {!!d.balances.length && <section aria-label="Personal shopping overview" className="rounded-lg border border-white/15 bg-zinc-950/70 px-3 pb-2">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <h3 className="font-semibold text-white">Personal budgets</h3>
        <button className="min-h-11 text-xs text-cyan-100 underline" onClick={()=>go("shopping")}>Manage list →</button>
      </div>
      {d.items>0 && <div className="mb-2 flex items-center gap-3 text-xs">
        <progress aria-label="Personal purchases" className="h-2 min-w-0 flex-1 accent-cyan-200" value={d.bought} max={d.items}/>
        <span>{d.bought} bought · {d.items-d.bought} pending</span>
      </div>}
      {d.buyHits.length>0 && <div className="mb-2 break-words rounded-md bg-amber-100/10 p-2 text-xs text-amber-100">
        <strong>{countLabel(d.buyHits.length,"buy target")} met</strong>
        <ul className="my-1 max-h-32 divide-y divide-white/10 overflow-y-auto">
          {d.buyHits.map(item=><li key={item.name} className="flex flex-wrap justify-between gap-x-2 py-1">
            <strong className="min-w-0">{item.name}</strong>
            <span>{fmt(Number(item.amount))} {item.unit} · Target ≤ {fmt(Number(item.buyAt))}</span>
          </li>)}
        </ul>
        <p>Saved quotes under 7 days old. Check live prices and your budget before buying.</p>
      </div>}
      {d.balances.map(({unit,budget,left,after,pick,spent,planned,paid,steps,receipt,unknown})=>{
        const missing=unknown-(paid?.missing??0);
        return <section key={unit} className="space-y-2 break-words border-t border-white/10 py-3 text-xs tabular-nums">
          <div className="flex flex-wrap justify-between gap-1">
            <strong className="text-sm text-white">{unit}</strong>
            <strong className={receipt || (left!==null && left<0)?"text-amber-200":"text-cyan-100"}>
              {receipt?"Check purchase costs":left===null?"No budget set":"Now · "+balance(left)}
            </strong>
          </div>
          <dl className="grid grid-cols-2 gap-2 text-zinc-300 sm:grid-cols-4">
            <div><dt>Budget</dt><dd className="font-semibold text-white">{budget===null?"Not set":fmt(budget)}</dd></div>
            <div><dt>{receipt?"Known spend":"Spent"}</dt><dd className="font-semibold text-white">{fmt(spent)}</dd></div>
            <div><dt>{missing?"Known planned cost":"Planned"}</dt><dd className="font-semibold text-white">{fmt(planned)}</dd></div>
            <div><dt>After plan</dt><dd className={after!==null && after<0?"text-amber-200":"font-semibold text-white"}>
              {unknown?"Incomplete":after===null?"Set budget":balance(after)}
            </dd></div>
          </dl>
          {paid && <p className={paid.net<0?"text-amber-200":"text-emerald-200"}>
            {!paid.comparisons.length?"No comparable prices":paid.net===0?"No net change":fmt(paid.net)+(paid.net>0?" saved":" extra")}
            {" · Compared "+paid.comparisons.length+" of "+paid.count}
          </p>}
          {receipt && <p className="text-amber-200">{paid?.missing} missing purchase {paid?.missing===1?"cost":"costs"} · Check {receipt.name}</p>}
          {missing>0 && <p className="text-amber-200">{missing} pending without a price</p>}
          {pick && pick.kind!=="receipt" && <span className="block break-words text-cyan-100">
            Next · {pick.item.name}
            {pick.kind==="refresh"?" · Recheck price":pick.kind==="wait"?" · Above target by "+fmt(pick.gap):
             pick.kind==="ready"?" · Fits budget"+(pick.reason==="target"?" · Target met":pick.reason==="low"?" · At saved low":""):pick.kind==="save"?" · Short "+fmt(pick.remaining):
              pick.kind==="quote"?" · Price needed":pick.kind==="budget"?" · Set budget":""}
          </span>}
          {steps.length>0 && <details>
            <summary className="cursor-pointer py-3 font-semibold text-cyan-100">Pending purchases · {steps.length}</summary>
            <ol className="max-h-52 divide-y divide-white/10 overflow-y-auto">
              {steps.map(({item,due,target,remaining},i)=><li key={item.name} className="py-2">
                <div className="flex flex-wrap justify-between gap-x-2">
                  <strong className="min-w-0">{i+1}. {item.name}</strong>
                  <span>{item.amount?fmt(Number(item.amount))+" "+unit:"Unpriced"}</span>
                </div>
                <p className="text-zinc-300">{item.priority??"Standard"}{due?" · Review price":""}
                  {target && <span className={target.met?"text-amber-100":""}> · {target.met?"Target met":"Target"} ≤ {fmt(target.limit)}</span>}
                  {remaining!==null?" · "+balance(remaining):""}
                </p>
              </li>)}
            </ol>
          </details>}
        </section>;
      })}
      {d.bought>0 && <p className="pb-1 text-xs text-zinc-400">Savings compare paid costs with the oldest of up to six saved quotes per item. Items without a baseline are excluded.</p>}
    </section>}
    {d.drops.length>0 && <details className="rounded-lg border border-emerald-200/30 bg-emerald-950/30 px-3"
      onToggle={event=>{if(event.currentTarget.open)window.gtag?.("event","character_dashboard_open",{tool:"support_gems",destination:"price_drops"});}}>
      <summary className="cursor-pointer py-3 text-emerald-100">
        <strong>{countLabel(d.drops.length,"price drop")} · Personal list</strong>
        <span className="mt-1 block break-words text-xs">{d.drops[0].name} · {fmt(d.drops[0].saving)} {d.drops[0].unit} less
          {d.drops.length>1?" · +"+(d.drops.length-1)+" more":""}</span>
      </summary>
      <p className="text-xs leading-5 text-zinc-300">Your last two saved quotes per item. Latest quote under 7 days old. Check live prices before buying. Balances include purchases and earlier items in your plan.</p>
      <ul className="mt-2 divide-y divide-white/10 text-sm tabular-nums">
        {d.drops.map(row=><li key={row.name} className="py-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <strong className="min-w-0 break-words">{row.name}</strong>
            <span className="text-emerald-100">{fmt(row.saving)} {row.unit} less</span>
          </div>
          <p className="break-words text-xs text-zinc-300">{fmt(row.previous)} → {fmt(row.cost)} {row.unit} · {row.days?countLabel(row.days,"day")+" ago":"Under 24h ago"}</p>
          <p className={row.remaining===null || row.remaining<0?"text-xs text-amber-200":"text-xs text-cyan-100"}>
            {row.remaining===null?row.missing:"After this item · "+(row.remaining<0?"Short by ":"Remaining ")+fmt(row.remaining)+" "+row.unit}
          </p>
        </li>)}
      </ul>
      <button className="min-h-11 text-cyan-100 underline" onClick={()=>go("shopping")}>Open personal shopping list →</button>
    </details>}
    {d.review && <button onClick={()=>go("summary")}
      className="block w-full rounded-lg border border-cyan-200/25 bg-cyan-950/20 p-3 text-left hover:border-cyan-200">
      <span className="flex flex-wrap items-center justify-between gap-1">
        <strong className="text-cyan-100">Last personal review · {countLabel(d.review.count,"price")}</strong>
        <span className="text-xs text-cyan-100 underline">View summary →</span>
      </span>
      <time className="text-xs text-zinc-300" dateTime={new Date(d.review.at).toISOString()}>
        {new Date(d.review.at).toLocaleString("en-US",{dateStyle:"medium",timeStyle:"short"})}
      </time>
      {d.review.impacts.map(({unit,lower,higher,same,delta,added})=><span key={unit}
        className="mt-2 flex flex-wrap justify-between gap-x-2 border-t border-white/10 pt-2 text-xs tabular-nums">
        <strong>{unit}</strong>
        <span className="flex flex-wrap gap-x-3">
          {lower+higher+same>0 && <span className={delta>0?"text-amber-200":"text-cyan-100"}>
            {delta===0?"No net change":fmt(delta)+(delta<0?" less":" more")}
          </span>}
          {added>0 && <span className="text-zinc-300">{countLabel(added,"first quote")}</span>}
        </span>
      </span>)}
    </button>}
  </section>;
}
