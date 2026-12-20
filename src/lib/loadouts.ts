import { validTotals, type Totals } from "./gear";

export type Loadout = {name:string; totals:Totals};
export const nameLimit = 40;

export function nameKey(name:string) {
  return name.trim().normalize("NFKC").toLowerCase();
}

// 旧存档没有此字段。导入时只保留名称和三项属性。
export function readLoadouts(value:unknown):Loadout[] {
  if (!Array.isArray(value)) throw new Error("Invalid loadout list");
  const names = new Set<string>();
  return value.map(item=>{
    if (typeof item?.name!=="string" || !item.name.trim() || item.name.trim().length>nameLimit ||
        names.has(nameKey(item.name)) || !validTotals(item.totals)) throw new Error("Invalid gear loadout");
    names.add(nameKey(item.name));
    const {Str,Dex,Int} = item.totals;
    return {name:item.name.trim(),totals:{Str,Dex,Int}};
  });
}

export function putLoadout(list:Loadout[],name:string,totals:Totals,original?:string) {
  if (original===undefined) return readLoadouts([...list,{name,totals}]);
  if (!list.some(l=>l.name===original)) throw new Error("Unknown gear loadout");
  return readLoadouts(list.map(l=>l.name===original ? {name,totals} : l));
}
