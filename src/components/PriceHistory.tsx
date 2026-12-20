import { useState } from "react";
import type { quoteTrends } from "@/lib/quoteTrends";
import type { Price } from "@/lib/weaponShelf";

const fmt=(n:number)=>n!==0 && Math.abs(n)<0.0001?"<0.0001":Math.abs(n).toLocaleString("en-US",{maximumFractionDigits:4});
type Trends=ReturnType<typeof quoteTrends>;

export function PriceHistory({trends,unit}:{trends:Trends;unit:Price["unit"]}){
  const [dropsOnly,setDropsOnly]=useState(false);
  const drops=trends.filter(t=>t.change!==null && t.change<0);
  const visible=dropsOnly?drops:trends;
  return <details className="my-3 rounded-lg border border-amber-200/30 bg-amber-100/5 px-3 text-sm"
    onToggle={e=>{if(e.currentTarget.open)window.gtag?.("event","gear_prices_open",{tool:"support_gems"});}}>
    <summary className="cursor-pointer py-3 font-bold text-amber-100">Net cost history · {unit} · {drops.length} lower</summary>
    <p className="text-zinc-300">Your saved quotes, newest first. Edit a net cost above to compare it with the last save. Each save records a snapshot, including unchanged prices. No live market feed.</p>
    <p className="mt-2 text-zinc-400">Matches the same baseline, alternative, DPS values and currency. Without a new quote, the latest saved price is used even if you restored an older plan. Budget uses Max swap cost above.</p>
    <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={dropsOnly} onChange={e=>setDropsOnly(e.target.checked)}/>Only lower costs</label>
    {!visible.length && <p className="pb-3 text-amber-100">{dropsOnly?"No lower costs found.":"Save a plan with a price in this currency to start tracking. Check invalid inputs above."}</p>}
    <ul className="max-h-96 divide-y divide-white/15 overflow-y-auto">
      {visible.map(t=><li key={t.key} className="space-y-1 py-3">
        <div className="flex flex-wrap justify-between gap-2">
          <strong className="min-w-0 break-words">{t.name}</strong>
          <span className="font-bold tabular-nums">{t.draft?"Unsaved":"Latest save"} · {fmt(t.current)} {unit}</span>
        </div>
        <p className={t.change===null || t.change===0?"text-zinc-300":t.change<0?"text-cyan-100":"text-amber-200"}>
          {t.change===null?"No earlier matching quote":t.change===0?"Unchanged":
            (t.change<0?"Down ":"Up ")+fmt(t.change)+(t.percent===null?"":" ("+fmt(t.percent)+"%)")+" from "+fmt(t.previous!)}
          {t.balance!==null && (t.balance<0?" · Over budget by "+fmt(t.balance):" · Within budget · "+fmt(t.balance)+" left")}
        </p>
        <p className="text-zinc-300">Low {fmt(t.low)} · High {fmt(t.high)}{t.draft?" · Includes unsaved quote":""}</p>
        {t.skipped>0 && <p className="text-amber-200">{t.skipped} saved with different DPS · excluded</p>}
        {!!t.points.length && <details>
          <summary className="cursor-pointer py-2 text-cyan-100">Saved quotes · {t.points.length}</summary>
          <ol>{t.points.map(p=><li className="flex flex-wrap justify-between gap-1 border-t border-white/10 py-2" key={p.time}>
            <span className="min-w-0 break-words">{new Date(p.time).toLocaleString()} · {p.title}</span>
            <strong>{fmt(p.cost)} {unit}</strong>
          </li>)}</ol>
        </details>}
      </li>)}
    </ul>
  </details>;
}
