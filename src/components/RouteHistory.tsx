import { useEffect, useState } from "react";
import { compareRoutes } from "@/lib/routeComparison";

const key = "poe2-route-runs-v1";
type Run = {time:number; fields:string[]};

function readRuns(): Run[] {
  const rows = JSON.parse(localStorage.getItem(key) ?? "[]");
  if (!Array.isArray(rows) || rows.length > 10 || rows.some(r =>
    !Number.isSafeInteger(r?.time) || r.time <= 0 || r.time > 8640000000000000 ||
    !Array.isArray(r.fields) || r.fields.some((v:unknown)=>typeof v !== "string") ||
    !compareRoutes(r.fields)) || new Set(rows.map(r=>r.time)).size !== rows.length)
    throw new Error("Invalid route history");
  return rows;
}

export function useRouteHistory() {
  const [runs,setRuns]=useState<Run[]>([]);
  const [error,setError]=useState("");
  useEffect(()=>{
    function refresh() {
      try { setRuns(readRuns()); setError(""); }
      catch { setError("Cannot read saved comparisons. You can still compare in this tab."); }
    }
    refresh();
    window.addEventListener("storage",refresh);
    return ()=>window.removeEventListener("storage",refresh);
  },[]);
  function update(change:string[]|number) {
    try {
      const rows=readRuns();
      const time=Date.now();
      if (typeof change!=="number" && (!compareRoutes(change) || rows.some(r=>r.time===time))) return false;
      const next=typeof change==="number" ? rows.filter(r=>r.time!==change)
        : [{time,fields:change.map(v=>String(Number(v)))},...rows].slice(0,10);
      if (next.length) localStorage.setItem(key,JSON.stringify(next));
      else localStorage.removeItem(key);
      setRuns(next);
      setError("");
      return time;
    } catch {
      setError("Could not update saved comparisons. Check browser storage.");
      return false;
    }
  }
  return {runs,error,update};
}

export function RouteHistory({runs,error,update}:ReturnType<typeof useRouteHistory>) {
  if (!runs.length) return error ? <p role="alert">{error}</p> : null;
  const better=runs.filter(({fields})=>{
    const {ping,spikes}=compareRoutes(fields)!;
    return ping<=0 && spikes<=0 && (ping<0 || spikes<0);
  }).length;
  return <section className="mt-6 border border-cyan-400/20 bg-zinc-950 p-5 text-sm">
    <h2 className="text-xl font-bold">Saved route comparisons</h2>
    <p className="my-2 text-cyan-200">{better} of {runs.length} improved at least one metric without worsening the other.</p>
    <p className="text-zinc-300">Without → with routing. Compare similar fights on the same gateway. Saved in this browser only.</p>
    {runs.map(({time,fields})=><div key={time} className="mt-3 border-t border-white/15 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <time className="text-zinc-400">{new Date(time).toLocaleString()}</time>
        <button className="min-h-11 underline" aria-label={"Delete comparison "+new Date(time).toLocaleString()}
          onClick={()=>update(time)}>Delete</button>
      </div>
      <div className="flex flex-wrap gap-x-5 font-semibold tabular-nums">
        <span>Ping {fields[0]} → {fields[1]} ms</span><span>Spikes {fields[2]} → {fields[3]}</span>
      </div>
      <p className="mt-1 text-zinc-300">{compareRoutes(fields)!.verdict}</p>
    </div>)}
    {error && <p role="alert">{error}</p>}
  </section>;
}
