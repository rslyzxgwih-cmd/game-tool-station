import {analyze,keys,labels,format,type Key} from "./rareAdvisor";
import {affixes,affixText} from "./rareAffixes";

export type Rare=ReturnType<typeof analyze>;
export const units=["Exalted","Divine","Chaos"] as const;
export type Unit=typeof units[number];
export const ledgerKey="poe2-rare-sales-v1";
export type Sale={
  id:string;name:string;base:string;slot:string;league:string;unit:Unit;
  amount:number;day:string;values:Record<Key,number>;mods:string[];
  receipt?:string;shared?:boolean;unlinked?:boolean;gearId?:string;cost?:number;
};
export const dayNow=()=>new Date().toISOString().slice(0,10);
export function validDay(day:string){
  return /^\d{4}-\d{2}-\d{2}$/.test(day)&&day>="2024-12-06"&&day<=dayNow()&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day;
}
export function price(s:string){
  return /^\d{1,7}(\.\d{1,3})?$/.test(s.trim()) && +s>0 ? +s : null;
}
export function summary(prices:number[]){
  const a=[...prices].sort((a,b)=>a-b);
  if(!a.length) return null;
  const middle=(a.length-1)/2;
  return {count:a.length,low:a[0],high:a[a.length-1],median:(a[Math.floor(middle)]+a[Math.ceil(middle)])/2};
}
export function asks(raw:string,unit:Unit){
  const rows=raw.trim().split(/[\n;]+/).map(x=>x.trim()).filter(Boolean);
  if(!rows.length)return null;
  if(rows.length>100)throw Error("Use at most 100 listings.");
  return summary(rows.map((line,i)=>{
    const m=/^(?:~(?:price|b\/o)\s+)?(\d+(?:\.\d+)?)\s*(ex|exalted|div|divine|chaos)?(?: orbs?)?$/i.exec(line);
    if(!m||!price(m[1])||(m[2]&&!unit.toLowerCase().startsWith(m[2].toLowerCase())))
      throw Error("Check listing "+(i+1)+". Use one positive "+unit+" price per line.");
    return Number(m[1]);
  }));
}
export const filters=(item:Rare)=>[
  ...item.special.map(a=>a.name+" ≥ "+(a.kind==="level"?a.value:Math.floor(a.value*90)/100)+(a.percent?"%":"")),
  ...item.positive.map(k=>labels[k]+" ≥ "+format(k,Math.floor(item.values[k]*0.9*100)/100).replace(/^\+/,""))
];
export function rolls(item:Pick<Sale,"values">&{mods?:string[]}){
  return [...affixes(item.mods??[]).map(affixText),...keys.filter(k=>item.values[k]).map(k=>format(k,item.values[k])+" "+labels[k])].join(" · ");
}
export function saleHint(text:string){
  const hints:{name:string;amount:string;unit:Unit}[]=[];
  for(const line of text.split(/\r?\n/)){
    const m=/^(.+?)\s+(?:sold for\s+|for\s+)?(\d{1,7}(?:\.\d{1,3})?)\s*(exalted|ex|divine|div|chaos)(?: orbs?)?\s*$/i.exec(line.trim());
    if(m&&price(m[2]))hints.push({name:m[1].trim(),amount:m[2],unit:units.find(u=>u.toLowerCase().startsWith(m[3].toLowerCase()))!});
  }
  return hints;
}
export function readSales(text:string|null):Sale[]{
  const a=JSON.parse(text??"[]");
  if(!Array.isArray(a)||a.length>500||!a.every(s=>s&&typeof s.id==="string"&&
    [s.name,s.base,s.slot,s.league].every(v=>typeof v==="string"&&v.trim())&&
    validDay(s.day)&&units.includes(s.unit)&&typeof s.amount==="number"&&price(String(s.amount))&&
    (s.cost===undefined||typeof s.cost==="number"&&(s.cost===0||price(String(s.cost))!==null))&&
    keys.every(k=>Number.isFinite(s.values?.[k]))&&Array.isArray(s.mods)&&s.mods.every((m:unknown)=>typeof m==="string")&&
    (s.receipt===undefined||typeof s.receipt==="string"&&/^[0-9a-f-]{36}$/.test(s.receipt))))
    throw Error("Invalid ledger. Back up browser data before editing.");
  return a;
}
export function duplicate(rows:Sale[],s:Sale){
  return rows.some(r=>r.day===s.day&&r.league.toLowerCase()===s.league.toLowerCase()&&r.unit===s.unit&&r.amount===s.amount&&r.name.toLowerCase()===s.name.toLowerCase()&&
    (r.unlinked||s.unlinked||(r.base===s.base&&rolls(r)===rolls(s))));
}
export function daily(rows:Sale[]){
  const totals=new Map<string,number>();
  for(const r of rows){
    const key=[r.day,r.league,r.unit].join(" · ");
    totals.set(key,Math.round(((totals.get(key)??0)+r.amount)*1000)/1000);
  }
  return [...totals].sort(([a],[b])=>b.localeCompare(a));
}
// 只发送分组摘要。不同赛季、底材、货币、属性组合和数值档不混合。
export function groupKey(s:Pick<Sale,"slot"|"base"|"league"|"unit"|"values">){
  const bands=keys.filter(k=>s.values[k]).map(k=>[k,Math.floor(s.values[k]/(k==="DPS"?50:k==="Life"?20:k==="Speed"?5:10))]);
  if(!bands.length)throw Error("No tracked rolls to match.");
  return JSON.stringify(["v1",s.league.trim().toLowerCase(),s.slot.toLowerCase(),s.base.toLowerCase(),s.unit,bands]);
}
export async function groupDigest(s:Parameters<typeof groupKey>[0]){
  return digest(groupKey(s));
}
async function digest(key:string){
  const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key));
  return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");
}

// 新报告只上传摘要。精细档、同底材宽档、跨底材同类档都锁定赛季、币种、装备类别和技能等级。
export async function matchGroups(s:Parameters<typeof groupKey>[0]&{mods:string[]}){
  const mods=affixes(s.mods), present=keys.filter(k=>s.values[k]!==0);
  if(!mods.length&&!present.length)throw Error("No tracked rolls to match.");
  const scope=[s.league.trim().toLowerCase(),s.slot.toLowerCase(),s.unit,s.mods.some(x=>/^corrupted$/i.test(x))];
  const steps={Life:20,Fire:10,Cold:10,Lightning:10,Chaos:10,Speed:5,Str:10,Dex:10,Int:10,DPS:50};
  function group(mode:"exact"|"similar"|"class"){
    const wide=mode!=="exact";
    const extra=mods.map(a=>[a.name,a.kind==="level"?a.value:Math.floor(a.value/(a.step*(wide?2:1)))]);
    // 保留关键属性及全部负面数值，放宽少量附带属性差异。
    const core=present.filter(k=>!wide||s.values[k]<0||s.values[k]>=steps[k]||k==="Speed"||k==="DPS");
    const band=(core.length||extra.length?core:present).map(k=>[k,Math.floor(s.values[k]/(steps[k]*(wide?2:1)))]);
    return digest(JSON.stringify(["v2",mode,scope,mode==="class"?null:s.base.toLowerCase(),band,extra]));
  }
  const [bucket,similar,family]=await Promise.all([group("exact"),group("similar"),group("class")]);
  return {bucket,similar,family};
}
