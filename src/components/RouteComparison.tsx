import type { useRouteBaseline } from "./useRouteBaseline";
import type { useRouteHistory } from "./RouteHistory";
import { useState } from "react";
import { baselineReady, compareRoutes, validReading } from "@/lib/routeComparison";

const delta=(n:number)=>n>0?"+"+n:String(n);

export function RouteComparison({onBaseline,onComplete,onSaved,history,children,requireBaseline=false,baseline,initial}:{
  baseline:ReturnType<typeof useRouteBaseline>;initial?:string[];
  requireBaseline?:boolean;
  onBaseline:()=>void;onComplete:()=>void;onSaved:()=>void;
  history:ReturnType<typeof useRouteHistory>;children:React.ReactNode;
}) {
  const [fields,setFields]=useState(initial ?? ["","","",""]);
  const [saved,setSaved]=useState<number>();
  const isSaved=history.runs.some(run=>run.time===saved);
  const result=compareRoutes(fields);
  const ready=baselineReady(fields);
  const matches=!!baseline.draft && fields[0].trim()===baseline.draft.ping && fields[2].trim()===baseline.draft.spikes;
  const invalid=fields.some(v=>v!=="" && !validReading(v));
  return <section className="mt-5 border-t border-white/15 pt-4 text-sm">
    <h4 className="font-bold text-white">Compare two runs</h4>
    <p className="mt-1 leading-6 text-zinc-300">Use the same gateway, fight length and spike threshold. Enter typical ping and count spikes for each run. Save the first run before leaving to test another route.</p>
    {["Without","With"].map((mode,j)=><fieldset key={mode} className="mt-4 min-w-0 rounded-lg border border-white/15 p-3">
      <legend className="px-1 font-semibold text-cyan-100">{j+1}. {mode} routing</legend>
      <div className="grid grid-cols-2 gap-2">
        {["Ping (ms)","Spikes"].map((label,i)=>{
          const index=i*2+j;
          return <label key={label} className="min-w-0 text-xs text-zinc-300">{label}
            <input className="mt-1 min-h-11 w-full min-w-0 rounded border border-white/20 bg-black px-2 text-base text-white aria-invalid:border-amber-300"
              inputMode="numeric" aria-label={mode+" "+label} value={fields[index]}
              aria-invalid={!!fields[index] && !validReading(fields[index])}
              onChange={e=>{
                const next=fields.map((v,k)=>k===index?e.target.value:v);
                setSaved(undefined);
                setFields(next);
                if(baselineReady(next) && !ready)onBaseline();
                if(compareRoutes(next) && !result)onComplete();
              }}/>
          </label>;
        })}
      </div>
      {j===0 && <div className="mt-3 text-xs text-zinc-300">
        <div className="flex flex-wrap items-center gap-x-4">
          <button type="button" disabled={!ready || matches} onClick={()=>baseline.save(fields)}
            className="min-h-11 rounded border border-cyan-200/40 px-3 font-bold text-cyan-100 disabled:opacity-60">
            {matches?"First run saved":baseline.draft?"Replace saved first run":"Save first run"}
          </button>
          {(baseline.draft || baseline.error) && <button type="button" className="min-h-11 underline" onClick={baseline.remove}>Delete saved first run</button>}
        </div>
        <p role="status" className="mt-2">{matches?"Return to this page in this browser and choose Resume comparison.":"Only the first run is kept in this browser until you delete or replace it."}</p>
        {baseline.error && <p role="alert" className="text-amber-200">{baseline.error}</p>}
      </div>}
    </fieldset>)}
    <div role="status" className="mt-3 text-cyan-100">
      {result ? <><strong>Ping {delta(result.ping)} ms · Spikes {delta(result.spikes)}</strong><p>{result.verdict}</p></> :
        invalid?<p className="text-amber-200">Use whole numbers from 0 to 99,999. Enter 0 if there were no spikes.</p>:
        ready?"First run ready. Enter the second run to see the difference.":"Start with your usual connection. Enter 0 if there were no spikes."}
    </div>
    {!result && (!requireBaseline || (ready && !invalid)) && children}
    {result && <div className="mt-3">
      <button disabled={isSaved} className="min-h-11 rounded bg-cyan-200 px-4 font-bold text-zinc-950 disabled:opacity-60"
        onClick={()=>{const time=history.update(fields); if (time){setSaved(time);onSaved();}}}>
        {isSaved ? "Saved in this browser" : "Save comparison"}
      </button>
      <p className="mt-1 text-xs text-zinc-300">Keeps the latest 10 saved comparisons on this device.</p>
    </div>}
    <button className="mt-2 min-h-11 underline" onClick={()=>{setSaved(undefined);setFields(["","","",""]);}}>Clear readings</button>
  </section>;
}
