import type { Entry } from "./planner";
import { types, readProfile, type Profile } from "./resistances";
import { compareGear, validTotals, type Totals } from "./gear";

export type Loadout = {name:string; totals:Totals; resistances?:Profile};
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
    return {name:item.name.trim(),totals:{Str,Dex,Int},
      ...(item.resistances===undefined ? {} : {resistances:readProfile(item.resistances)})};
  });
}

export function putLoadout(list:Loadout[],name:string,totals:Totals,original?:string,resistances?:Profile) {
  const next={name,totals,resistances};
  if (original===undefined) return readLoadouts([...list,next]);
  if (!list.some(l=>l.name===original)) throw new Error("Unknown gear loadout");
  return readLoadouts(list.map(l=>l.name===original ? next : l));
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
