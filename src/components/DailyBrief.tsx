"use client";
import {useState} from "react";
import type {Tracked} from "@/lib/gearHub";
import type {Sale} from "@/lib/rareSales";
import {analyze} from "@/lib/rareAdvisor";
import {dailyBrief,type Report} from "@/lib/dailyBrief";
import {BriefReminder} from "./BriefReminder";

export type BriefProps={gear:Tracked[];sales:Sale[];stillListed:(g:Tracked)=>void;openSale:(id:string)=>void};
const number=new Intl.NumberFormat("en-US",{maximumFractionDigits:4});
const signed=(n:number)=>(n>0?"+":"")+number.format(n);
const button="rounded-lg border border-zinc-500 px-3 py-2 hover:border-amber-200";

export function DailyBrief({gear,sales,league,now,report,stillListed,openSale}:BriefProps&{league:string;now:number;report?:Report}){
  const [note,setNote]=useState("");
  const brief=dailyBrief(gear,sales,league,now,report);
  const {due,mover,crossed}=brief;
  const current=due[0],first=crossed[0]??report?.alerts[0];
  return <section className="space-y-4 rounded-xl border border-amber-300/30 bg-amber-100/[0.035] p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-lg font-bold text-amber-200">Daily gear brief</h3>
      <span className="text-xs text-zinc-300">{brief.today} UTC · {league}</span>
    </div>
    {report&&<div className="grid gap-3 sm:grid-cols-2">
      <a className="rounded-lg bg-black/30 p-3 hover:bg-zinc-800" href="#targets">
        <strong className="block text-base text-cyan-200">{report.alerts.length} targets met · {crossed.length} crossed ↓</strong>
        {first?first.side+" · "+first.name+" at "+number.format(first.price)+" ex each":report.missing?"Some prices unavailable.":"No matches in the latest quotes."}
        <span className="mt-1 block text-xs text-zinc-400">Crossings compare the latest quote with 24h earlier.</span>
      </a>
      <div className="rounded-lg bg-black/30 p-3">
        <strong className="block text-base text-white">Largest 24h move</strong>
        {mover?<><span className={mover.daily!<0?"text-rose-200":"text-emerald-200"}>{signed(mover.daily!)} ex</span> · {mover.item.name} × {mover.item.qty}
          <span className="mt-1 block text-xs text-zinc-400">Current quantity · quotes through {new Date(mover.point!.time).toISOString().slice(0,10)} UTC</span></>:
          report.paired?"No change among comparable holdings.":"No holdings with comparable quotes."}
      </div>
    </div>}
    {current&&<div className="space-y-2 border-l-2 border-amber-300 pl-3">
      <p className="font-semibold text-white">Listings to review · {due.length}</p>
      <p>{analyze(current.text).name} · Listed since {current.since} UTC</p>
      <div className="flex flex-wrap gap-2">
        <button className={button} onClick={()=>{
          try{stillListed(current);setNote("Checked for today. The original listing date is unchanged.");window.rareEvent?.("brief_listing_checked")}
          catch{setNote("Could not update this listing. Refresh and check your saved gear.")}
        }}>Still listed</button>
        <button className={button+" text-cyan-200"} onClick={()=>openSale(current.id)}>Record sale ↓</button>
      </div>
    </div>}
    {note&&<p role="status">{note}</p>}
    <div className="grid gap-3 sm:grid-cols-2">
      {[brief.current,brief.previous].map((rows,i)=><div key={i}>
        <strong className="block text-white">{i?"Yesterday":"Today"} · rare sales</strong>
        {rows.length?rows.map(r=><p key={r.unit}>{r.count} sold · {number.format(r.total)} {r.unit}
          <span className="block text-xs text-zinc-400">{r.profit===null?"Cost unknown":"Profit "+signed(r.profit)+" "+r.unit+" on "+r.known+"/"+r.count+" sales"}</span>
        </p>):<span className="text-zinc-400">None recorded</span>}
      </div>)}
    </div>
    <BriefReminder/>
  </section>
}
