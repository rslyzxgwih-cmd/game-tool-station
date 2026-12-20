"use client";

import { useState } from "react";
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

export function LagCheck() {
  const [answers, setAnswers] = useState<Observation[]>(["","",""]);
  const [ping,frame,persists] = answers;
  const retest = ping === "yes" && frame === "no";
  const result = checkLag(ping,frame,persists);
  return <section className="mt-6 border border-cyan-400/20 bg-zinc-950 p-5">
    <h2 className="text-xl font-bold">Check a recent fight</h2>
    <p className="mt-2 text-sm text-zinc-300">Use the in-game performance graphs. This check uses your observations and does not measure your connection.</p>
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
              setAnswers(next);
              if (checkLag(next[0],next[1],next[2])) window.gtag?.("event","lag_check_complete",{tool:"lag_check"});
            }}/>{["Yes","No",i === 2 ? "Not tested" : "Unsure"][j]}
          </label>)}</div>
      </fieldset>)}
    <div aria-live="polite">{result && <div className="mt-6 border-l-2 border-cyan-200 bg-cyan-950/30 p-4">
      <h3 className="font-bold text-cyan-200">{advice[result][0]}</h3>
      <p className="mt-2 text-sm leading-6">{advice[result][1]}</p>
      {result === "route" && <>
        <p className="my-3 text-sm text-amber-100">Optional test · We may earn a referral reward if you sign up through this link.</p>
        <a href="https://www.exitlag.com/refer/10318560" target="_blank" rel="noopener noreferrer sponsored" data-placement="lag_result"
          className="inline-flex min-h-11 items-center rounded bg-amber-200 px-4 font-bold text-zinc-950">Try ExitLag</a>
      </>}
    </div>}</div>
    <button className="mt-4 min-h-11 text-sm text-zinc-300 underline" onClick={() => setAnswers(["","",""])}>Reset check</button>
  </section>;
}
