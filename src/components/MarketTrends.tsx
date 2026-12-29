import { useMemo } from "react";
import {chartPoints,dailyMovers} from "@/lib/marketTrends";
import type {Quote} from "@/lib/market";

const day=(t:number)=>new Date(t).toISOString().slice(0,10);
const fmt=new Intl.NumberFormat("en-US",{maximumSignificantDigits:5});

export function History({row}:{row:Quote}){
  const chart=chartPoints(row.points);
  return <>
    {!!chart.length && <figure className="my-2 rounded bg-zinc-900 px-2 py-3">
      <svg viewBox="0 0 280 80" className="w-full text-cyan-300" role="img" aria-label={row.name+" price in Exalted Orbs. Values listed below."}>
        {[8,40,72].map(y=><path key={y} d={"M8 "+y+"H272"} stroke="#3f3f46"/>)}
        {chart.slice(1).map((p,i)=><line key={p.time} x1={chart[i].x} y1={chart[i].y} x2={p.x} y2={p.y}
          stroke="currentColor" strokeWidth={2} strokeDasharray={p.gap?"4 5":undefined}/>)}
        {chart.map(p=><circle key={p.time} cx={p.x} cy={p.y} r={3.5} fill="currentColor">
          <title>{day(p.time)} · {fmt.format(p.price)} ex</title></circle>)}
      </svg>
      <figcaption className="text-xs text-zinc-300">
        <span className="flex justify-between"><span>{day(chart[0].time)}</span><span>{day(chart[chart.length-1].time)}</span></span>
        {chart.some(p=>p.gap) && <span>Dashed lines span missing days.</span>}
      </figcaption>
    </figure>}
    {row.points.map(p=><p key={p.time}>{day(p.time)} · {fmt.format(p.price)} ex</p>)}
  </>;
}

export function Movers({rows,pick}:{rows:Quote[];pick:(name:string)=>void}){
  const stats=useMemo(()=>dailyMovers(rows,Date.now()),[rows]);
  return <details className="my-4 rounded border border-white/15 px-4 text-sm">
    <summary className="cursor-pointer py-4 font-bold text-amber-100">Daily movers · {stats?stats.count+" comparable items":"Insufficient data"}</summary>
    {stats?<div className="pb-4">
      <p>{day(stats.start)} → {day(stats.end)} UTC · Exalted Orbs</p>
      <p className="my-2 text-zinc-400">This group only. We use the consecutive days with the most matches ending within 48 hours. Select an item to look it up.</p>
      <div className="grid gap-5 md:grid-cols-2">
        {(["gainers","losers"] as const).map(side=><div key={side}>
          <h3 className="font-bold">{side==="gainers"?"Top gainers":"Top losers"}</h3>
          {!stats[side].length && <p>No {side} in this window.</p>}
          {stats[side].map(({row,price,change})=><button type="button" key={row.id} onClick={()=>pick(row.name)}
            className="flex min-h-11 w-full items-center justify-between gap-2 border-b border-zinc-800 text-left hover:bg-white/5">
            <span>{row.name} · {fmt.format(price)} ex</span>
            <span className={change>0?"text-emerald-300":"text-rose-300"}>{change>0?"+":""}{change.toFixed(2)}%</span>
          </button>)}
        </div>)}
      </div>
    </div>:<p className="pb-4">No recent pair of consecutive daily prices for this group.</p>}
  </details>
}
