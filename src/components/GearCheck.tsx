import type { GearDestination } from "@/lib/dashboard";
import { UpgradeList, type ListOwner, type ListActions } from "./UpgradeList";
import type { Profile } from "@/lib/resistances";
import type { ItemRes } from "@/lib/resistanceText";
import { SwapReview } from "./SwapReview";
import type { ResistanceResults } from "@/lib/swapReview";
import { ItemPaste } from "./ItemPaste";
import { emptyBonuses, itemSwap, modifiers, validBonus } from "@/lib/affixes";
import { GearLoadouts } from "./GearLoadouts";
import type { Loadout, Pair, SaveLoadouts } from "@/lib/loadouts";
import { WatchSummary } from "./PriceTargets";
import { PlanHistory, RankingContext } from "./PlanHistory";
import type { RankingArchive, RankingRecord } from "@/lib/rankingArchive";
import { useEffect, useState, useImperativeHandle, useRef, type Ref } from "react";
import { compareGear, parseTotals, stats, type Totals } from "@/lib/gear";
import type { Entry } from "@/lib/planner";

const labels:Record<string,string> = {
  lost:"New shortfall",short:"Still short",gained:"Newly met",met:"Still met",
  future:"Higher level needed",unknown:"Requirements unverified",
};
const input = "w-full min-w-0 rounded-md border border-white/20 bg-black px-2 py-2 text-base tabular-nums";
const button = "min-h-11 rounded-md border border-white/20 px-3 text-sm font-bold disabled:opacity-40";
const fields = (value?:Totals)=>stats.map(k=>value ? String(value[k]) : "");

export function GearCheck({navigateGear,archive,owner,entries,level,baseline,save,savedOnly,loadouts,comparison,saveLoadouts,applyRes,children,res,resOpen,snapshot,loadResistance}:{
  navigateGear:Ref<(key:GearDestination)=>void>;archive:RankingArchive;owner:ListOwner;
  snapshot?:Profile;loadResistance:(values?:Profile)=>void;
  children: React.ReactNode;res:ResistanceResults;resOpen:boolean;
  applyRes:(side:"Old"|"New",res:ItemRes)=>void;
  loadouts:Loadout[];comparison?:Pair;saveLoadouts:SaveLoadouts;
  entries:Entry[];level:number;baseline?:Totals;save:(value?:Totals)=>void;savedOnly:boolean;
}) {
  const shopping=useRef<ListActions>(null);
  useImperativeHandle(navigateGear,()=>(key:GearDestination)=>{
    const list=key==="summary" || key==="shopping" || key==="quotes";
    if(list)setShowList(true);
    if(key==="gear")setOpen(true);
    requestAnimationFrame(()=>{
      if(list)shopping.current?.personal(key);
      const id=list?"upgrade-list":key==="history"?"upgrade-history":key==="targets"?"price-targets":
        loadouts.length>1?"all-alternatives":"gear-check";
      if(id==="all-alternatives"){
        const parent=document.getElementById("saved-comparison");
        if(parent instanceof HTMLDetailsElement)parent.open=true;
      }
      const section=document.getElementById(id);
      if(section instanceof HTMLDetailsElement)section.open=true;
      const focus=section instanceof HTMLDetailsElement?section.querySelector("summary"):section;
      focus?.focus({preventScroll:true});
      section?.scrollIntoView({block:"start"});
    });
  });
  const [restore,setRestore]=useState<RankingRecord>();
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    if(!restore)return;
    const parent=document.getElementById("saved-comparison");
    const ranking=document.getElementById("all-alternatives");
    if(parent instanceof HTMLDetailsElement && ranking instanceof HTMLDetailsElement){
      parent.open=true;ranking.open=true;
      ranking.querySelector("summary")?.focus({preventScroll:true});
      ranking.scrollIntoView({block:"start"});
    }
    setRestore(undefined);
  },[restore]);
  const [showList,setShowList]=useState(false);
  const [open,setOpen] = useState(false);
  const [current,setCurrent] = useState(()=>fields(baseline));
  const [proposed,setProposed] = useState(()=>fields(baseline));
  const [byItem,setByItem] = useState(false);
  const [oldItem,setOld] = useState(emptyBonuses);
  const [newItem,setNew] = useState(emptyBonuses);
  const before = parseTotals(current);
  const swap = itemSwap(before,oldItem,newItem);
  const after = byItem ? swap.after : parseTotals(proposed);
  const display = byItem ? fields(after ?? undefined) : proposed;
  const result = before && after ? compareGear(entries,level,before,after) : null;
  const single=loadouts.length===1 ? loadouts[0] : undefined;
  const matches = !!baseline && !!before && stats.every(k=>before[k]===baseline[k]);
  return <>
  <section id="gear-check" tabIndex={-1} className="scroll-mt-40 rounded-xl border border-cyan-200/20 bg-zinc-950 p-4 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h2 className="text-base font-bold">Gear swap check</h2>
        <p className="text-zinc-300">{savedOnly ? entries.length+" saved skills" : "Selected skill · "+entries[0].name} · Level {level}</p></div>
      <button className={button+" text-amber-200"} aria-expanded={showList||open||resOpen}
        onClick={()=>{
          if(showList && !open && !resOpen){setShowList(false);return;}
          if(!open && !resOpen)setShowList(true);
          requestAnimationFrame(()=>document.getElementById("upgrade-list")?.focus());
        }}>
        {open||resOpen?"Go to shopping list":showList?"Hide shopping list":"Shopping list"} · {owner.plan?.items.filter(i=>i.bought).length??0}/{owner.plan?.items.length??0} bought
      </button>
      <button aria-expanded={open} className={button+" bg-cyan-100 text-zinc-950"} onClick={()=>{
        if (!open) window.gtag?.("event","gear_check_open",{tool:"support_gems"});
        setOpen(!open);
      }}>{open?"Close gear check":"Compare gear"}</button>
    </div>
    <WatchSummary archive={archive} list={loadouts} temporary={owner.temporary}/>
    <PlanHistory archive={archive} list={loadouts} restore={(record,first)=>{
      setOpen(true);setRevision(v=>v+1);setRestore(record);
      saveLoadouts(loadouts,[record.base.name,first]);
      window.gtag?.("event","gear_plan_restore",{tool:"support_gems"});
    }}/>
    {!open && (comparison || single) && <button className="mt-3 min-h-11 w-full break-words rounded-md border border-cyan-300/30 bg-cyan-950/40 px-3 py-2 text-left text-cyan-100"
      onClick={()=>{
        setOpen(true);
        window.gtag?.("event","gear_check_open",{tool:"support_gems"});
        requestAnimationFrame(()=>{
          const panel=document.getElementById(single?"upgrade-preview":"saved-comparison");
          if (panel instanceof HTMLDetailsElement) {
            panel.open=true;
            panel.querySelector("summary")?.focus({preventScroll:true});
            panel.scrollIntoView({block:"start"});
          }
        });
      }}>{single ? (single.draft?"Open upgrade draft · ":"Test an upgrade · ")+single.name :
        "Resume comparison · "+comparison?.join(" → ")}</button>}
    <div hidden={!open} className="mt-4 space-y-4">
      <p className="leading-6 text-zinc-300">Enter current character totals including the equipped item. Enter After totals directly or calculate them from item bonuses. Use whole numbers from 0 to 99,999. Only starting skill requirements are checked. Verify weapon type, actual gem level and other restrictions in game.</p>
      <div className="flex flex-wrap gap-2">
        <button className={button+" aria-pressed:bg-cyan-950"} aria-pressed={!byItem} onClick={()=>setByItem(false)}>Manual totals</button>
        <button className={button+" aria-pressed:bg-cyan-950"} aria-pressed={byItem} onClick={()=>{
          if (!byItem) window.gtag?.("event","gear_affix_open",{tool:"support_gems"});
          setByItem(true);
        }}>Item bonuses</button>
      </div>
      {byItem && <fieldset className="min-w-0 space-y-3 rounded-md border border-white/15 p-3">
        <legend className="px-1 font-bold text-cyan-100">Compare two items</legend>
        <p className="text-zinc-300">Flat bonuses only. Enter +All Attributes once in All. Leave absent bonuses blank. For percentage or conditional effects, use measured totals in Manual totals.</p>
        {open && <ItemPaste applyRes={applyRes} apply={(side,value)=>(side==="Old"?setOld:setNew)(value)}/>}
        <div className="grid max-w-xl grid-cols-[3rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2">
          <span>Stat</span><span>Old item</span><span>New item</span>
          {modifiers.map(k=><div key={k} className="contents">
            <strong>{k}</strong>
            {[oldItem,newItem].map((item,j)=><input key={j} aria-label={(j?"New item ":"Old item ")+k}
              className={input+" aria-invalid:border-amber-300"} inputMode="numeric" placeholder="0"
              value={item[k]} aria-invalid={!validBonus(item[k])}
              onChange={e=>(j?setNew:setOld)({...item,[k]:e.target.value})}/>)}
          </div>)}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>After = Current − Old + New</span>
          <button className={button} onClick={()=>{setOld(emptyBonuses);setNew(emptyBonuses);}}>Clear bonuses</button>
        </div>
      </fieldset>}
      <div className="grid max-w-xl grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1fr)_3.75rem] items-center gap-2">
        <span>Stat</span><span>Current</span><span>After</span><span>Δ</span>
        {stats.map((k,i)=><div key={k} className="contents">
          <strong>{k}</strong>
          {[current,display].map((values,j)=><input key={j} className={input} inputMode="numeric"
            aria-label={(j?"After ":"Current ")+k} value={values[i]} readOnly={byItem && j===1}
            aria-invalid={!!values[i] && !/^\d{1,5}$/.test(values[i].trim())}
            onChange={e=>(j?setProposed:setCurrent)(values.map((v,n)=>n===i?e.target.value:v))}/>)}
          <span className="text-xs tabular-nums">{before && after ? (after[k]>before[k]?"+":"")+(after[k]-before[k]) : "–"}</span>
        </div>)}
      </div>
      <div className="flex flex-wrap gap-2">
        {byItem ? <button className={button} disabled={!after} onClick={()=>{
          if (after) {setProposed(fields(after));setByItem(false);}
        }}>Use result in manual totals</button> :
          <button className={button} disabled={!before} onClick={()=>setProposed([...current])}>Copy current to after</button>}
        <button className={button} disabled={!before || matches} onClick={()=>before && save(before)}>{matches?"Current totals saved":"Save current totals"}</button>
        {baseline && <button className={button} onClick={()=>save(undefined)}>Forget saved totals</button>}
      </div>
      <div role="status" className="rounded-md bg-cyan-950/40 p-3">
        {result ? <>
          <p className="font-bold">{result.lost} newly short · {result.gained} newly met</p>
          {stats.some(k=>result.target[k]>0) ? <p className="mt-1">Minimum totals across verified skills at your level · {stats.map(k=>result.target[k]+" "+k).join(" / ")}</p>
            : <p>No verified skills at your level.</p>}
        </> : byItem ? swap.error : "Fill all six fields with valid totals to compare."}
      </div>
      <a href="#swap-review" className="inline-flex min-h-11 items-center font-bold text-cyan-200 underline">Review skills and resistances ↓</a>
      <p className="text-xs text-zinc-400">Current totals and named loadouts are saved separately for each character.</p>
      <RankingContext.Provider value={{...archive,restore,temporary:owner.temporary}}>
      <GearLoadouts revision={revision} comparison={comparison} list={loadouts} save={saveLoadouts} snapshot={snapshot} load={item=>{
          setByItem(false);setProposed(fields(item.totals));setOld(emptyBonuses);setNew(emptyBonuses);
          loadResistance(item.resistances);
        }}
        before={before} after={after} entries={entries} level={level}/>
      </RankingContext.Provider>
      {result && <ul className="max-h-96 divide-y divide-white/10 overflow-y-auto">{result.rows.map(({entry,state,gaps,prior})=>
        <li className="py-3" key={entry.slug}>
          <div className="flex flex-wrap justify-between gap-2"><strong>{entry.name}</strong>
            <span className={state==="lost"||state==="short"?"text-amber-200":"text-cyan-100"}>{labels[state]}</span></div>
          {state!=="unknown" && <>
            <p className="my-1 text-zinc-400">Lv {entry.level} · {entry.attributes} · {entry.weapon}</p>
            <p>Current gap · {prior.join(", ")||"None"} / After gap · {gaps.join(", ")||"None"}</p>
          </>}
        </li>)}</ul>}
    </div>
  </section>
  {children}
  {(open || resOpen) && <SwapReview before={before} after={after} gear={result} res={res}
    scope={(savedOnly?"Saved skills":entries[0].name)+" · Lv "+level} />}
  {(open || resOpen || showList) && <UpgradeList ref={shopping} owner={owner}/>}
  </>;
}
