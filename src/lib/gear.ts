import type { Entry } from "./planner";

export const stats = ["Str","Dex","Int"] as const;
export type Totals = Record<typeof stats[number],number>;

export function validTotals(value:unknown):value is Totals {
  if (!value || typeof value!=="object") return false;
  return stats.every(k=>{
    const n = (value as Totals)[k];
    return Number.isSafeInteger(n) && n>=0 && n<=99999;
  });
}

export function parseTotals(fields:string[]):Totals|null {
  if (fields.length!==3 || fields.some(v=>!/^\d{1,5}$/.test(v.trim()))) return null;
  return {Str:Number(fields[0]),Dex:Number(fields[1]),Int:Number(fields[2])};
}

function requirements(text?:string):Totals|null {
  if (!text) return null;
  const result = {Str:0,Dex:0,Int:0};
  for (const part of text.split(",")) {
    const m = /^(\d+) (Str|Dex|Int)$/.exec(part.trim());
    if (!m) return null;
    const key = m[2] as keyof Totals;
    if (result[key] || !Number(m[1])) return null;
    result[key]=Number(m[1]);
  }
  return result;
}

export function compareGear(entries:Entry[],level:number,before:Totals,after:Totals) {
  const target = {Str:0,Dex:0,Int:0};
  const rows = entries.map(entry=>{
    const req = requirements(entry.attributes);
    if (!req || !entry.level) return {entry,state:"unknown",gaps:[],prior:[]};
    const future = entry.level>level;
    if (!future) for (const k of stats) target[k]=Math.max(target[k],req[k]);
    const deficit = (totals:Totals)=>stats.filter(k=>totals[k]<req[k]).map(k=>(req[k]-totals[k])+" "+k);
    const prior = deficit(before), gaps = deficit(after);
    const state = future ? "future" : gaps.length ? (prior.length?"short":"lost") : (prior.length?"gained":"met");
    const worsening = stats.some(k=>after[k]<req[k] && after[k]<before[k]);
    return {entry,state,gaps,prior,worsening};
  });
  const order = ["lost","short","gained","met","future","unknown"];
  rows.sort((a,b)=>order.indexOf(a.state)-order.indexOf(b.state)||a.entry.name.localeCompare(b.entry.name));
  return {rows,target,lost:rows.filter(r=>r.state==="lost").length,gained:rows.filter(r=>r.state==="gained").length};
}
