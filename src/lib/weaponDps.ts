export type Weapon={physical:string;elemental:string;chaos:string;aps:string};
export const blankWeapon:Weapon={physical:"",elemental:"",chaos:"",aps:""};
const damage=["physical","elemental","chaos"] as const;
const normalize=(value:string)=>value.normalize("NFKC").trim().replace(/[–—−~～]/g,"-");

export function weaponDps(item:Weapon) {
  if (!Object.values(item).some(s=>s.trim())) return null;
  const speed=normalize(item.aps).replace(",",".");
  if(!/^\d{1,2}(?:\.\d{1,3})?$/.test(speed) || Number(speed)<=0)
    return {error:"Enter attacks per second, e.g. 1.50."};
  const sums={physical:0,elemental:0,chaos:0};
  for(const key of damage) {
    const value=normalize(item[key]);
    if(!value) continue;
    const ranges=value.split(",");
    if(ranges.length>(key==="elemental"?3:1)) return {error:"Too many "+key+" ranges."};
    for(const range of ranges) {
      const m=/^(\d{1,6})\s*(?:-|to|至)\s*(\d{1,6})$/i.exec(range.trim());
      if(!m || +m[1]>+m[2]) return {error:"Check "+key+" damage. Enter low-high, e.g. 20-40."};
      sums[key]+=Number(m[1])+Number(m[2]);
    }
  }
  // 以千分之一攻速和整数伤害求和，比较时保留完整精度。
  const rate=Math.round(Number(speed)*1000);
  const avg=(sums.physical+sums.elemental+sums.chaos)/2;
  if(!avg) return {error:"Add at least one non-zero damage range."};
  return {avg,total:avg*rate/1000,physical:sums.physical*rate/2000,
    elemental:sums.elemental*rate/2000,chaos:sums.chaos*rate/2000};
}

const labels:Record<string,string>={
  "physical damage":"physical","物理伤害":"physical","物理傷害":"physical",
  "elemental damage":"elemental","元素伤害":"elemental","元素傷害":"elemental",
  "chaos damage":"chaos","混沌伤害":"chaos","混沌傷害":"chaos",
  "fire damage":"fire","cold damage":"cold","lightning damage":"lightning",
  "火焰伤害":"fire","冰霜伤害":"cold","闪电伤害":"lightning",
  "火焰傷害":"fire","冰冷傷害":"cold","閃電傷害":"lightning",
  "attacks per second":"aps","每秒攻击次数":"aps","每秒攻擊次數":"aps","每秒攻击速度":"aps"
};

export function parseWeapon(text:string):Weapon {
  if(text.length>16000) throw new Error("Paste one weapon at a time.");
  const fields=new Map<string,string>();
  const lines=text.normalize("NFKC").split(/\r?\n/);
  if(lines.filter(l=>/^\s*(rarity|稀有度)\s*:/i.test(l)).length>1)
    throw new Error("Paste one weapon at a time.");
  for(const line of lines) {
    const i=line.indexOf(":");
    if(i<0) continue;
    const label=line.slice(0,i).trim().toLowerCase();
    const key=Object.hasOwn(labels,label)?labels[label]:undefined;
    if(!key) continue;
    if(fields.has(key)) throw new Error("Repeated stat. Paste only one weapon.");
    const value=line.slice(i+1).replace(/\s*\((?:augmented|已增强|已增強|增幅|增强|增強)\)/gi,"").trim();
    if(!value) throw new Error("Empty "+label+" line. Check the tooltip.");
    fields.set(key,value);
  }
  const elements=["fire","cold","lightning"].map(k=>fields.get(k)).filter(Boolean);
  if(fields.has("elemental") && elements.length) throw new Error("Use combined or separate elemental lines, not both.");
  const item={physical:fields.get("physical")??"",elemental:fields.get("elemental")??elements.join(", "),
    chaos:fields.get("chaos")??"",aps:fields.get("aps")??""};
  const result=weaponDps(item);
  if(!result?.total) throw new Error(result?.error??"No weapon stats found. Enter the tooltip values manually.");
  return item;
}
