export const types = ["Fire","Cold","Lightning","Chaos"] as const;
export type Resistance = {total:number; cap:number};
export type Profile = Resistance[];
export type SwapRow = {total:string;cap:string;old:string;next:string;newCap:string; direct?:string};

export function readProfile(value:unknown):Profile {
  if (!Array.isArray(value) || value.length!==types.length || !value.every(r=>
    Number.isInteger(r?.total) && Math.abs(r.total)<=9999 &&
    Number.isInteger(r.cap) && r.cap>=0 && r.cap<=90)) throw new Error("Invalid resistance profile");
  return value.map(({total,cap})=>({total,cap}));
}

export function initialRows(profile?:Profile):SwapRow[] {
  return types.map((_,i)=>({total:String(profile?.[i].total??""),cap:String(profile?.[i].cap??75),old:"",next:"",newCap:""}));
}

export function points(text:string, fallback?:number) {
  const s=text.normalize("NFKC").trim().replace(/^−/,"-");
  if (!s) return fallback;
  return /^[+-]?\d{1,4}%?$/.test(s) ? Number(s.replace("%","")) : undefined;
}

export function baseline(rows:SwapRow[]):Profile|undefined {
  const values=rows.map(r=>({total:points(r.total),cap:points(r.cap)}));
  try {return readProfile(values);} catch {return undefined;}
}

// 角色面板的未封顶数值已含旧装备和当前惩罚。只计算被替换部分的差值。
export function compareResistance(type:typeof types[number],row:SwapRow,oldAll:string,newAll:string) {
  const total=points(row.total), cap=points(row.cap), newCap=points(row.newCap,cap);
  const old=points(row.old,0), next=points(row.next,0);
  const removed=type==="Chaos"?0:points(oldAll,0), added=type==="Chaos"?0:points(newAll,0);
  if (cap===undefined || cap<0 || cap>90 || newCap===undefined || newCap<0 || newCap>90)
    return {error:"Enter caps from 0 to 90."} as const;
  if (removed===undefined || added===undefined) return {error:"Check the All elemental fields."} as const;
  if (old===undefined || next===undefined) return {error:"Use whole numbers for item bonuses."} as const;
  if (total===undefined) return {error:row.total.trim()?"Check the uncapped total.":"Enter an uncapped total."} as const;
  const after=row.direct===undefined ? total-old-removed+next+added : points(row.direct);
  if (after===undefined) return {error:"Enter the uncapped After total."} as const;
  const current=Math.min(total,cap), effective=Math.min(after,newCap);
  return {after,current,effective,change:effective-current,margin:after-newCap,previous:total-cap};
}

// 方案保留换装后的绝对数值，重新载入时不会重复套用装备词缀。
export function loadResistanceRows(rows:SwapRow[],profile?:Profile):SwapRow[] {
  return rows.map((r,i)=>({total:r.total,cap:r.cap,old:"",next:"",
    newCap:String(profile?.[i].cap??""),direct:String(profile?.[i].total??"")}));
}

export function clearResistanceRows(rows:SwapRow[]):SwapRow[] {
  return rows.map(r=>({total:r.total,cap:r.cap,old:"",next:"",newCap:""}));
}

export function afterProfile(rows:SwapRow[],oldAll:string,newAll:string):Profile|undefined {
  const values=rows.map((r,i)=>({
    total:r.direct===undefined ? compareResistance(types[i],r,oldAll,newAll).after : points(r.direct),
    cap:points(r.newCap,points(r.cap))
  }));
  try { return readProfile(values); } catch { return undefined; }
}
