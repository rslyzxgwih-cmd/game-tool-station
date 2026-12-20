import { compareGear, stats, type Totals } from "./gear";
import { compareResistance, types } from "./resistances";

export type ResistanceResults = ReturnType<typeof compareResistance>[];

export function reviewSwap(before:Totals|null,after:Totals|null,gear:ReturnType<typeof compareGear>|null,res:ResistanceResults) {
  const risks:string[]=[], gains:string[]=[], remaining:string[]=[], missing:string[]=[], buffer:string[]=[];
  const changes:string[]=[];
  let checked=0;
  if (!before || !after || !gear) missing.push("Complete Current and After totals in Gear swap check.");
  else {
    for (const k of stats) {
      const diff=after[k]-before[k];
      changes.push(k+" "+(diff>0?"+":"")+diff);
    }
    for (const {entry,state,gaps,prior,worsening} of gear.rows) {
      if (state==="unknown") {missing.push(entry.name+" · Unverified starting requirements");continue;}
      if (state==="future") {missing.push(entry.name+" · Requires level "+entry.level);continue;}
      checked++;
      if (state==="lost") risks.push(entry.name+" · Now short "+gaps.join(", "));
      if (state==="gained") gains.push(entry.name+" · Meets starting attributes now");
      if (state==="short") {
        (worsening?risks:remaining).push(entry.name+" · Gap "+prior.join(", ")+" → "+gaps.join(", "));
      }
    }
  }
  const unchecked:string[]=[];
  types.forEach((name,i)=>{
    const r=res[i];
    if (!r || r.change===undefined) {unchecked.push(name);return;}
    const label=name+" · "+r.current+"% → "+r.effective+"%";
    if (r.change<0) risks.push(label+" ("+r.change+" pp)");
    if (r.change>0) gains.push(label+" (+"+r.change+" pp)");
    if (r.margin<0) remaining.push(name+" · "+(-r.margin)+" pp below the new cap");
    const prev=Math.max(0,r.previous), next=Math.max(0,r.margin);
    if (prev!==next) buffer.push(name+" · "+prev+" → "+next+" pp above cap");
  });
  if (unchecked.length) missing.push("Check resistance inputs · "+unchecked.join(", "));
  const fix=gear && after ? stats.filter(k=>gear.target[k]>after[k]).map(k=>"+"+(gear.target[k]-after[k])+" "+k) : [];
  const heading=risks.length?"Review losses before swapping":missing.length?"Partial comparison":
    remaining.length?"Shortfalls remain":gains.length?"Gains with no new shortfalls":"No new shortfalls detected";
  return {heading,risks,gains,remaining,missing,buffer,changes,fix,checked,resCount:types.length-unchecked.length};
}
