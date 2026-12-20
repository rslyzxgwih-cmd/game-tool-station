import { types, type SwapRow } from "./resistances";

export const resistanceKeys = [...types,"Elemental"] as const;
export type ItemRes = Record<typeof resistanceKeys[number],string>;
export const emptyRes:ItemRes={Fire:"",Cold:"",Lightning:"",Chaos:"",Elemental:""};
const names=new Map<string,keyof ItemRes>([
  ["fire","Fire"],["cold","Cold"],["lightning","Lightning"],["chaos","Chaos"],
  ["火焰","Fire"],["火","Fire"],["冰霜","Cold"],["冰冷","Cold"],["冰","Cold"],
  ["闪电","Lightning"],["閃電","Lightning"],["混沌","Chaos"]
]);

// 完整匹配抗性词缀。最大抗性、穿透、条件效果和抗性需求均不匹配。
export function resistanceLine(line:string) {
  const text=line.toLowerCase().replace(/\s*\((?:implicit|explicit|crafted|enchant|rune|corrupted)\)$/,"");
  const prefix=/^([+-])\s*(\d{1,4})(?:\(\d{1,4}[-–]\d{1,4}\))?%\s*(?:to\s+)?(.+)$/.exec(text);
  const suffix=/^([^+\-]+?)\s*([+-])\s*(\d{1,4})%$/.exec(text);
  if(!prefix && !suffix) return null;
  const amount=prefix?Number(prefix[1]+prefix[2]):Number(suffix![2]+suffix![3]);
  const name=prefix?prefix[3]:suffix![1];
  if (/^(?:all elemental resistances?|(?:所有|全部|全)元素抗性)$/.test(name))
    return {keys:["Elemental"] as (keyof ItemRes)[],amount};
  if(!/(?: resistances?|抗性)$/.test(name)) return null;
  const keys=name.split(/\s+and\s+|\s*[和与與、及]\s*/).map(s=>names.get(s.replace(/(?: resistances?|抗性)$/,"").trim()));
  if(keys.length>2 || new Set(keys).size!==keys.length || !keys.every((k):k is keyof ItemRes=>k!==undefined)) return null;
  return {keys,amount};
}

export function replaceSide(rows:SwapRow[],side:"Old"|"New",values:ItemRes) {
  const column=side==="Old"?"old":"next";
  return rows.map((r,i)=>({...r,[column]:values[types[i]]}));
}
