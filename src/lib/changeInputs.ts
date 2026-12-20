import { stats, validTotals } from "./gear";
import { types } from "./resistances";
import type { Loadout } from "./loadouts";
export const attributeKeys=[...stats,"All attributes"] as const;
export const resistanceKeys=[...types,"All elemental"] as const;
export const capKeys=types.map(type=>`${type} cap` as const);
export type Changes=Partial<Record<typeof attributeKeys[number]|typeof resistanceKeys[number]|typeof capKeys[number],string>>;

export function applyChanges(base:Loadout,inputs:Changes) {
  const values:Partial<Record<keyof Changes,number>>={};
  const keys=base.resistances ? [...attributeKeys,...resistanceKeys,...capKeys] : attributeKeys;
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
    total:total+(values[types[i]]??0)+(types[i]==="Chaos"?0:values["All elemental"]??0),
    cap:cap+(values[capKeys[i]]??0)
  }));
  if (resistances?.some(r=>Math.abs(r.total)>9999)) return {error:"Resulting uncapped resistances must stay between -9,999 and 9,999."};
  const invalid=resistances?.findIndex(r=>r.cap<0 || r.cap>90)??-1;
  if (invalid>=0) return {error:types[invalid]+" cap must end between 0 and 90%. Enter the change, not the final cap."};
  return {totals,resistances};
}

// 草稿只保留允许的整数输入。损坏的草稿不影响读取配装。
export function readDraft(base:Loadout,raw:unknown):Changes|undefined {
  if (!raw || typeof raw!=="object" || Array.isArray(raw)) return;
  const draft:Changes={};
  const keys=base.resistances ? [...attributeKeys,...resistanceKeys,...capKeys] : attributeKeys;
  for (const key of keys) {
    const value=(raw as Record<string,unknown>)[key];
    if (value===undefined) continue;
    if (typeof value!=="string") return;
    if (value.trim()) draft[key]=value.trim();
  }
  return applyChanges(base,draft)?.totals ? draft : undefined;
}
