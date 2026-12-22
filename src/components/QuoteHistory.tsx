import { useRef, useState } from "react";
import { quoteLimit, quoteStatus, quoteTrend, type Target } from "@/lib/upgradePlan";

const fmt=(n:number)=>n.toLocaleString("en-US",{maximumFractionDigits:4});

export function QuoteHistory({item,now}:{item:Target;now:number}){
  const [selected,setSelected]=useState<number|null>(null);
  const comparison=useRef<HTMLDivElement>(null);
  const trend=quoteTrend(item);
  if(!trend)return null;
  const {low,high,points,aboveLow}=trend;
  const active=selected!==null && points[selected]?selected:points.length-1;
  const point=points[active];
  const baseIndex=active===points.length-1?active-1:active;
  const base=points[baseIndex];
  const due=quoteStatus(item,now).due;
  const percent=base?.percent;
  const relative=percent==null?"":Math.abs(percent)<0.01?"<0.01%":Math.abs(percent).toLocaleString("en-US",{maximumFractionDigits:2})+"%";
  return <details className="min-w-0 basis-full rounded-lg bg-zinc-950/50 px-3">
    <summary className="min-h-11 cursor-pointer py-3 text-xs font-semibold text-cyan-100">
      Price history · {points.length}{points.length>1 && (low===high?" · Unchanged":aboveLow===0?" · At saved low":" · Low "+fmt(low))}
    </summary>
    <div className="min-w-0 break-words pb-3 text-xs tabular-nums">
      {due && <p className="mb-2 font-semibold text-amber-200">Recheck the latest quote before buying.</p>}
      <p className="text-zinc-300">Up to {quoteLimit} recent manual quotes · {item.unit}</p>
      {points.length>1?<div className="mx-auto mt-2 max-w-lg">
        <div className="flex flex-wrap justify-between gap-x-3">
          <strong className="text-emerald-200">Low {fmt(low)}</strong>
          <span>High {fmt(high)}</span>
          <span>Latest {fmt(points[points.length-1].amount)}</span>
        </div>
        <div className="relative mx-3 my-3 h-20 border-y border-dashed border-white/20">
          <svg aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible text-cyan-200" viewBox="0 0 100 100" preserveAspectRatio="none">
            <polyline fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke"
              points={points.map(p=>p.x+","+p.y).join(" ")}/>
          </svg>
          {points.map((p,i)=><span key={i} aria-hidden="true" style={{left:p.x+"%",top:p.y+"%"}}
            className={"absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-zinc-950 "+
              (p.lowest?"bg-emerald-300":"bg-cyan-200")+(active===i?" ring-2 ring-white ring-offset-2 ring-offset-zinc-950":"")}/>)}
        </div>
        <div className="flex justify-between text-zinc-400"><span>Oldest</span><span>Quote order</span><span>Latest</span></div>
        <p className="mt-2 text-cyan-100" aria-live="polite">Quote {active+1} · {fmt(point.amount)} {item.unit} · {point.lowest?"Saved low":fmt(point.aboveLow)+" above low"}</p>
        {base && <div ref={comparison} aria-live="polite" aria-atomic="true" className="mt-2 scroll-mt-44 rounded-md border border-white/15 bg-zinc-900 p-3">
          <p className="text-zinc-300">Latest vs {baseIndex===points.length-2?"previous quote":"quote "+(baseIndex+1)} · {fmt(base.amount)} → {fmt(points[points.length-1].amount)} {item.unit}</p>
          <p className={"mt-1 text-sm font-bold "+(base.change<0?"text-emerald-200":base.change>0?"text-amber-200":"text-white")}>
            {base.change===0?"No change":(base.change<0?"Down ":"Up ")+fmt(Math.abs(base.change))+" "+item.unit+(relative?" ("+relative+")":"")}
          </p>
          {base.amount===0 && base.change!==0 && <p className="mt-1 text-zinc-400">No percentage change from a zero price.</p>}
        </div>}
        <p className="mt-1 text-zinc-400">Select an earlier quote to compare it with the latest. Select the latest to reset.</p>
      </div>:<p className="mt-1 text-zinc-300">Save another quote to see a trend.</p>}
      <ol className="mx-auto mt-1 max-w-lg">
        {points.map((p,i)=><li key={i}>
          <button type="button" disabled={points.length===1} aria-pressed={i===active} onClick={()=>{
            setSelected(i);
            requestAnimationFrame(()=>comparison.current?.scrollIntoView({block:"nearest",inline:"nearest"}));
          }}
            className={"flex min-h-11 w-full flex-wrap items-center justify-between gap-x-2 rounded px-2 text-left "+(active===i?"bg-cyan-100/10":"hover:bg-white/5")}>
            <span>{i+1} · {p.at===null?"Date unknown":new Date(p.at).toLocaleString("en-US",{dateStyle:"medium",timeStyle:"medium"})}</span>
            <strong className={points.length>1 && p.lowest?"text-emerald-200":"text-white"}>{fmt(p.amount)}</strong>
          </button>
        </li>)}
      </ol>
    </div>
  </details>;
}
