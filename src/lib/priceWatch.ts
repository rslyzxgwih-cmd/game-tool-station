import { readLoadouts, type Loadout } from "./loadouts";
import { loadoutKey } from "./loadoutRanking";
import { currencies, priceNumber, type Price } from "./weaponShelf";
import type { RankingRecord } from "./rankingArchive";

export type WatchPair={base:Loadout;item:Loadout;unit:Price["unit"];from:string;to:string};
export type PriceWatch=WatchPair & {target:string};
export const watchLimit=30;
export const watchKey=(w:WatchPair)=>JSON.stringify([loadoutKey(w.base),loadoutKey(w.item),w.unit,priceNumber(w.from),priceNumber(w.to)]);

export function readWatches(raw:unknown):PriceWatch[]{
  if(!Array.isArray(raw)||raw.length>watchLimit)throw Error("Invalid price watches");
  const seen=new Set<string>();
  return raw.map((row:PriceWatch)=>{
    const {unit,target,from,to}=row;
    if(!currencies.includes(unit)||[target,from,to].some(s=>typeof s!=="string"||s.length>24)||priceNumber(target)===null)
      throw Error("Invalid price target");
    const [base,item]=readLoadouts([row.base,row.item].map(({name,totals,resistances})=>({name,totals,resistances})));
    const clean={base,item,unit,target:target.trim(),from:from.trim(),to:to.trim()};
    const key=watchKey(clean);
    if(seen.has(key))throw Error("Duplicate price target");
    seen.add(key);
    return clean;
  });
}

export function priceGap(cost:number,target:string){
  return (Math.round(cost*10000)-Math.round(priceNumber(target)!*10000))/10000;
}

// 只检查有同通货报价的最新存档，伤害条件改变时不回退到更早的低价。
export function watchResults(watches:PriceWatch[],records:RankingRecord[],list:Loadout[]){
  const current=new Set(list.map(loadoutKey));
  const latest=new Map<string,{cost:number;from:string;to:string;time:number;title:string}>();
  for(const record of [...records].sort((a,b)=>b.time-a.time)){
    const base=loadoutKey(record.base);
    for(const row of record.rows){
      const item=loadoutKey(row.item);
      for(const unit of currencies){
        const cost=priceNumber(row.prices[unit]??"");
        const id=JSON.stringify([base,item,unit]);
        if(cost!==null && !latest.has(id))latest.set(id,{cost,from:record.start,to:row.dps,time:record.time,title:record.title});
      }
    }
  }
  return watches.map(w=>{
    const base=loadoutKey(w.base),item=loadoutKey(w.item);
    const quote=latest.get(JSON.stringify([base,item,w.unit]));
    const reason=!current.has(base)||!current.has(item)?"Paused · loadout changed or missing":
      !quote?"Waiting for a saved quote":priceNumber(quote.from)!==priceNumber(w.from)||priceNumber(quote.to)!==priceNumber(w.to)?
      "Paused · latest quote has different DPS":"";
    const gap=!reason && quote?priceGap(quote.cost,w.target):null;
    return {w,quote:reason?undefined:quote,reason,gap,hit:gap!==null && gap<=0};
  }).sort((a,b)=>Number(b.hit)-Number(a.hit));
}
