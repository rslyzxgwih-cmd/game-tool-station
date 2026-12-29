"use client";

import { useRouteBaseline } from "./useRouteBaseline";
import { RouteHistory, useRouteHistory } from "./RouteHistory";
import { RouteComparison } from "./RouteComparison";
import { useState, useRef, useEffect } from "react";
import { checkLag, type Observation } from "@/lib/lag";

const advice = {
  observe: ["Collect a sample", "Watch both graphs during a fight. Compare the exact moment you feel a delay with a quiet moment, then repeat this check."],
  mixed: ["Both graphs spike", "Lower one graphics setting and repeat the encounter. If frame time settles while ping still jumps, run the check again with those results."],
  graphics: ["Start with frame time", "Try lowering effects quality or closing a background recording app, one change at a time. Compare the same fight. A routing service cannot fix a rendering stall."],
  stable: ["No spikes observed", "Compare your usual ping with a nearby gateway. If both graphs stay flat, check input delay and skill animation timing before changing your network."],
  improved: ["Keep the working setup", "Restore one change at a time to find what helped. Repeat during your usual play hours before spending money."],
  retest: ["Rule out local congestion", "Pause downloads, try Ethernet if available and compare a nearby gateway. Change one thing at a time and watch ping during similar fights."],
  route: ["Compare network routes", "A route issue is possible. Check for server problems and repeat at a different time first. If spikes persist, alternate runs with and without a routing tool on the same gateway. Compare spike frequency and typical ping. Improvement is not guaranteed."],
};

export function LagCheck({promotion="route"}:{promotion?:string}={}) {
  const history=useRouteHistory();
  const baseline=useRouteBaseline();
  const [resumed,setResumed]=useState<string[]|null>(null);
  const [answers, setAnswers] = useState<Observation[]>(["","",""]);
  const reported=useRef(new Set<string>());
  const source=useRef<{placement:string;guide?:string}|null>(null);
  useEffect(()=>{
    const entry=window.lagEntry;
    source.current??=entry && Date.now()<=entry.until?entry:{placement:"unattributed"};
    window.lagPlacement=source.current.placement;
    window.lagGuide=source.current.guide;
    delete window.lagEntry;
    return ()=>{delete window.lagPlacement;delete window.lagGuide;};
  },[]);
  function report(name:string) {
    if (!window.gtag || reported.current.has(name)) return;
    reported.current.add(name);
    window.gtag("event",name,{tool:"lag_check",partner:"exitlag",...(window.lagGuide && {entry_guide:window.lagGuide}),entry_placement:window.lagPlacement??"unattributed"});
  }
  function updateAnswers(next:Observation[]) {
    setAnswers(next);
    const outcome=checkLag(next[0],next[1],next[2]);
    report("lag_check_start");
    if (outcome) report("lag_check_complete");
    if (outcome==="route") report("lag_route_ready");
  }
  const [ping,frame,persists] = answers;
  const retest = ping === "yes" && frame === "no";
  const result = checkLag(ping,frame,persists);
  return <><section className="mt-6 border border-cyan-400/20 bg-zinc-950 p-5">
    {resumed ? <>
      <h2 className="text-xl font-bold">Finish your route comparison</h2>
      <RouteComparison key="resumed" baseline={baseline} initial={resumed} history={history}
        onBaseline={()=>report("lag_baseline_ready")} onComplete={()=>report("lag_comparison_done")}
        onSaved={()=>report("lag_comparison_saved")}>{null}</RouteComparison>
      <button type="button" className="mt-3 min-h-11 underline" onClick={()=>{reported.current.clear();setResumed(null);}}>Back to lag check</button>
    </> : <>
    {!answers.some(Boolean) && (baseline.draft || baseline.error) && <aside className="mb-6 rounded-lg border border-cyan-200/30 bg-cyan-950/30 p-4 text-sm">
      {baseline.draft && <>
        <h2 className="font-bold text-cyan-100">Saved first run · {baseline.draft.ping} ms · {baseline.draft.spikes} spikes</h2>
        <p className="my-2 text-zinc-300">{new Date(baseline.draft.time).toLocaleString()} · Use the same gateway and test duration.</p>
        <button type="button" className="mr-4 min-h-11 rounded bg-cyan-200 px-4 font-bold text-zinc-950"
          onClick={()=>{const d=baseline.draft;if(d)setResumed([d.ping,"",d.spikes,""]);}}>Resume comparison</button>
      </>}
      {baseline.error && <p role="alert">{baseline.error}</p>}
      <button type="button" className="min-h-11 underline" onClick={baseline.remove}>Delete saved first run</button>
    </aside>}
    <h2 className="text-xl font-bold">Check a recent fight</h2>
    <p className="mt-2 text-sm text-zinc-300">Use the in-game performance graphs. This check uses your observations and does not measure your connection.</p>
    {!answers.some(Boolean) && !baseline.draft && <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-cyan-200">Already tested your connection?</summary>
      <p className="mt-2">Ping still spikes during delays after pausing downloads, trying Ethernet and testing a nearby gateway. FPS and frame time stay stable.</p>
      <button type="button" className="min-h-11 text-cyan-200 underline"
        onClick={()=>updateAnswers(["yes","no","yes"])}>Yes, all of that matches. Compare routes</button>
    </details>}
    {["Did ping spike during the delay?", "Did frame time spike or FPS drop at the same moment?",
      "Do ping spikes persist after pausing downloads, testing a wired connection and trying a nearby gateway?"]
      .slice(0,retest ? 3 : 2).map((question,i) =>
      <fieldset key={i} className="mt-5">
        <legend className="font-semibold">{i+1}. {question}</legend>
        <div className="mt-2 flex flex-wrap gap-2">{(["yes","no","unknown"] as const).map((v,j) =>
          <label key={v} className={"flex min-h-11 cursor-pointer items-center gap-2 rounded border px-3 text-sm " +
            (answers[i] === v ? "border-cyan-200 bg-cyan-950" : "border-zinc-700")}>
            <input type="radio" name={"lag-"+i} checked={answers[i] === v} onChange={() => {
              const next = [...answers];
              next[i] = v;
              if (i !== 2) next[2] = "";
              updateAnswers(next);
            }}/>{["Yes","No",i === 2 ? "Not tested" : "Unsure"][j]}
          </label>)}</div>
      </fieldset>)}
    <div>{result && <div className="mt-6 border-l-2 border-cyan-200 bg-cyan-950/30 p-4">
      <h3 aria-live="polite" className="font-bold text-cyan-200">{advice[result][0]}</h3>
      <p className="mt-2 text-sm leading-6">{advice[result][1]}</p>
      {result === "route" && <RouteComparison baseline={baseline} history={history} requireBaseline={promotion==="baseline"}
        onBaseline={()=>report("lag_baseline_ready")} onComplete={()=>report("lag_comparison_done")}
        onSaved={()=>report("lag_comparison_saved")}>
        {(promotion==="route" || promotion==="baseline") && <aside className="mt-4 rounded-lg border border-amber-200/30 bg-amber-100/5 p-3">
          <h5 className="font-bold text-amber-100">Optional routing test</h5>
          <p className="my-2 leading-5 text-zinc-200">You can compare any routing service you already use. If you want to check ExitLag plans, save your first run before leaving, then come back with your second reading.</p>
          <p className="mb-3 text-xs leading-5 text-amber-100">Affiliate link · We may earn a commission if you subscribe. Check pricing and renewal terms before signing up.</p>
          <a href="https://www.exitlag.com/refer/10318560" target="_blank" rel="noopener noreferrer sponsored" data-placement="lag_result"
            className="inline-flex min-h-11 items-center rounded bg-amber-200 px-4 font-bold text-zinc-950">View ExitLag plans ↗</a>
        </aside>}
      </RouteComparison>}
    </div>}</div>
    <button className="mt-4 min-h-11 text-sm text-zinc-300 underline" onClick={() => {reported.current.clear();setAnswers(["","",""]);}}>Reset check</button>
  </>}</section><RouteHistory {...history}/></>;
}
