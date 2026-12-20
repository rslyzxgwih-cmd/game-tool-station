import { readDraft, type Changes } from "./changeInputs";
import type { Entry } from "./planner";
import { types, readProfile, type Profile } from "./resistances";
import { compareGear, stats, validTotals, type Totals } from "./gear";

export type Loadout = {name:string; totals:Totals; resistances?:Profile; draft?:Changes};
export type Pair = [string,string];
export type SaveLoadouts = (list:Loadout[],pair?:Pair)=>void;

// 仅恢复仍存在且不同的两个方案。旧备份和失效引用不影响角色数据。
export function readPair(list:Loadout[],value:unknown):Pair|undefined {
  if (!Array.isArray(value) || value.length!==2 || value[0]===value[1] ||
    !value.every(name=>list.some(item=>item.name===name))) return undefined;
  return [value[0],value[1]];
}

export const nameLimit = 40;

export function nameKey(name:string) {
  return name.trim().normalize("NFKC").toLowerCase();
}

// 旧方案不含抗性。保留缺失状态，不用角色当前抗性代填。
export function readLoadouts(value:unknown):Loadout[] {
  if (!Array.isArray(value)) throw new Error("Invalid loadout list");
  const names = new Set<string>();
  return value.map(item=>{
    if (typeof item?.name!=="string" || !item.name.trim() || item.name.trim().length>nameLimit ||
        names.has(nameKey(item.name)) || !validTotals(item.totals)) throw new Error("Invalid gear loadout");
    names.add(nameKey(item.name));
    const {Str,Dex,Int} = item.totals;
    const base:Loadout={name:item.name.trim(),totals:{Str,Dex,Int},
      ...(item.resistances===undefined ? {} : {resistances:readProfile(item.resistances)})};
    const draft=readDraft(base,item.draft);
    return draft ? {...base,draft} : base;
  });
}

export function putLoadout(list:Loadout[],name:string,totals:Totals,original?:string,resistances?:Profile) {
  const next={name,totals,resistances};
  if (original===undefined) return readLoadouts([...list,next]);
  if (!list.some(l=>l.name===original)) throw new Error("Unknown gear loadout");
  return readLoadouts(list.map(l=>{
    if (l.name!==original) return l;
    const same=stats.every(k=>l.totals[k]===totals[k]) && JSON.stringify(l.resistances)===JSON.stringify(resistances);
    return same ? {...next,draft:l.draft} : next;
  }));
}

export function compareLoadouts(a:Loadout,b:Loadout,entries:Entry[],level:number) {
  const left=a.resistances, right=b.resistances;
  const resists=left && right ? types.map((type,i)=>{
    const oldCap=left[i].cap, cap=right[i].cap;
    const before=Math.min(left[i].total,oldCap), after=Math.min(right[i].total,cap);
    return {type,oldCap,cap,before,after,delta:after-before,margin:right[i].total-cap};
  }) : null;
  return {gear:compareGear(entries,level,a.totals,b.totals),resists};
}

export function loadoutChecklist(destination:Loadout,gear:ReturnType<typeof compareGear>,level:number) {
  const checked=gear.rows.filter(r=>r.state!=="unknown" && r.state!=="future").length;
  const attributes=stats.flatMap(k=>{
    const gap=gear.target[k]-destination.totals[k];
    return gap>0 ? ["+"+gap+" "+k] : [];
  });
  // 即使起始方案缺少抗性，目标方案也可以独立计算距上限的差值。
  const resistances=destination.resistances?.flatMap(({total,cap},i)=>
    total<cap ? [types[i]+" +"+(cap-total)+(cap-total===1?" pt":" pts")] : []);
  const lines=[
    checked ? "Starting attributes: "+(attributes.join(", ") || "Requirements met for checked skills.")
      : "Starting attributes: No eligible skills to check.",
    "Resistance caps: "+(resistances ? resistances.join(", ") || "All four reached." : "No data saved for this set."),
    checked+" of "+gear.rows.length+" skills checked at level "+level+"."
  ];
  const skipped=gear.rows.flatMap(({entry,state})=>state==="future" ?
    [entry.name+" (level "+entry.level+")"] : state==="unknown" ? [entry.name+" (unverified)"] : []);
  if (skipped.length) lines.push("Excluded: "+skipped.join(", "));
  const title="Gear checklist · "+destination.name;
  return {title,lines,text:[title,...lines].join("\n")};
}

// 为试算生成未占用的名称，截断时保留完整的 Unicode 码点。
export function upgradeName(list:Loadout[],base:string) {
  const used=new Set(list.map(l=>nameKey(l.name)));
  for (let n=1; ;n++) {
    const tail=n===1?" upgrade":" upgrade "+n;
    let prefix="";
    for (const char of base) {
      if (prefix.length+char.length+tail.length>nameLimit) break;
      prefix+=char;
    }
    const candidate=prefix.trimEnd()+tail;
    if (!used.has(nameKey(candidate))) return candidate;
  }
}
