import { useState } from "react";
import { compareRoutes } from "@/lib/routeComparison";

const delta=(n:number)=>n>0?"+"+n:String(n);

export function RouteComparison({onComplete}:{onComplete:()=>void}) {
  const [fields,setFields]=useState(["","","",""]);
  const result=compareRoutes(fields);
  return <section className="mt-5 border-t border-white/15 pt-4 text-sm">
    <h4 className="font-bold text-white">Did the new route help?</h4>
    <p className="mt-1 leading-6 text-zinc-300">Record two equal runs on the same gateway, with and without a routing service. Count spikes using the same threshold. Keep this tab open. Your readings stay here.</p>
    <div className="mt-3 grid max-w-md grid-cols-[5rem_1fr_1fr] items-center gap-2">
      <span>Metric</span><span>Without</span><span>With</span>
      {["Ping (ms)","Spikes"].map((label,i)=><div key={label} className="contents">
        <span>{label}</span>
        {["Without","With"].map((mode,j)=>{
          const index=i*2+j;
          return <input key={mode} className="min-h-11 w-full min-w-0 rounded border border-white/20 bg-black px-2 text-base"
            inputMode="numeric" aria-label={mode+" "+label} value={fields[index]}
            onChange={e=>{
              const next=fields.map((v,k)=>k===index?e.target.value:v);
              setFields(next);
              if (compareRoutes(next)) onComplete();
            }}/>;
        })}
      </div>)}
    </div>
    <div role="status" className="mt-3 text-cyan-100">
      {result ? <><strong>Ping {delta(result.ping)} ms · Spikes {delta(result.spikes)}</strong><p>{result.verdict}</p></> :
        "Enter four whole numbers from 0 to 99,999. Lower is better."}
    </div>
    <button className="mt-2 min-h-11 underline" onClick={()=>setFields(["","","",""])}>Clear readings</button>
  </section>;
}
