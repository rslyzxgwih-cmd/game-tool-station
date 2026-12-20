import { stats, validTotals } from "./gear";
import { types } from "./resistances";
import { compareLoadouts, loadoutChecklist, type Loadout } from "./loadouts";
import type { Entry } from "./planner";

export const attributeKeys=[...stats,"All attributes"] as const;
export const resistanceKeys=[...types,"All elemental"] as const;
export type Changes=Partial<Record<typeof attributeKeys[number]|typeof resistanceKeys[number],string>>;

export function previewChanges(base:Loadout,inputs:Changes,entries:Entry[],level:number) {
  const values:Partial<Record<keyof Changes,number>>={};
  const keys=base.resistances ? [...attributeKeys,...resistanceKeys] : attributeKeys;
  for (const key of keys) {
    const value=inputs[key]?.normalize("NFKC").trim().replace(/^−/,"-");
    if (!value) continue;
    if (!/^[+-]?\d{1,5}$/.test(value)) return {error:key+" needs a whole number from -99,999 to 99,999."};
    values[key]=Number(value);
  }
  if (!Object.keys(values).length) return null;
  const totals={...base.totals};
  for (const k of stats) totals[k]+=(values[k]??0)+(values["All attributes"]??0);
  if (!validTotals(totals)) return {error:"Resulting attributes must stay between 0 and 99,999."};
  // 在未封顶抗性上应用净差值，混沌抗性不计入全元素。
  const resistances=base.resistances?.map(({total,cap},i)=>({
    total:total+(values[types[i]]??0)+(types[i]==="Chaos"?0:values["All elemental"]??0),cap
  }));
  if (resistances?.some(r=>Math.abs(r.total)>9999)) return {error:"Resulting uncapped resistances must stay between -9,999 and 9,999."};
  const proposed={...base,totals,resistances};
  const {gear,resists}=compareLoadouts(base,proposed,entries,level);
  return {proposed,gear,resists,lines:loadoutChecklist(proposed,gear,level).lines};
}
