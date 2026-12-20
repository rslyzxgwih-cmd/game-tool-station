import type { RankingRecord } from "./rankingArchive";
import { loadoutKey, type Estimate } from "./loadoutRanking";
import type { Loadout } from "./loadouts";
import { priceNumber, type Price } from "./weaponShelf";

type Point={time:number;title:string;cost:number;from:number|null;to:number|null};
const diff=(a:number,b:number)=>(Math.round(a*10000)-Math.round(b*10000))/10000;

// 只把用户主动修改的价格作为新报价。恢复方案时，历史价格仍按原时间排序。
export function quoteTrends(records:RankingRecord[],base:Loadout,list:Loadout[],unit:Price["unit"],
  estimates:Map<string,Estimate>,edited:Set<string>,start:string,budget:string){
  const limit=priceNumber(budget),baseKey=loadoutKey(base);
  const groups=new Map<string,Point[]>();
  for(const record of [...records].sort((a,b)=>b.time-a.time)){
    if(loadoutKey(record.base)!==baseKey)continue;
    for(const row of record.rows){
      const cost=priceNumber(row.prices[unit]??"");
      if(cost===null)continue;
      const key=loadoutKey(row.item);
      const points=groups.get(key)??[];
      points.push({time:record.time,title:record.title,cost,from:priceNumber(record.start),to:priceNumber(row.dps)});
      groups.set(key,points);
    }
  }
  return list.flatMap(item=>{
    const key=loadoutKey(item),history=groups.get(key);
    if(!history?.length || key===baseKey)return [];
    const entry=estimates.get(key);
    let draft:number|null=null;
    try{
      if(edited.has(unit+key) && entry)draft=priceNumber(entry.amount);
    }catch{ return []; }
    // DPS 有变化时把报价分组。没有新输入时，以最近一次存档的数值为准。
    let from=history[0].from,to=history[0].to;
    if(draft!==null){
      try{from=priceNumber(start);to=priceNumber(entry!.dps);}
      catch{return [];}
    }
    const points=history.filter(p=>p.from===from && p.to===to);
    const current=draft??points[0]?.cost;
    const previous=points[draft===null?1:0]?.cost;
    const change=previous===undefined?null:diff(current,previous);
    const percent=change===null || !previous?null:100*change/previous;
    return [{key,name:item.name,points,skipped:history.length-points.length,current,previous,change,percent,
      draft:draft!==null,low:Math.min(current,...points.map(p=>p.cost)),high:Math.max(current,...points.map(p=>p.cost)),
      balance:limit===null?null:diff(limit,current)}];
  }).sort((a,b)=>(a.change??Infinity)-(b.change??Infinity)||a.name.localeCompare(b.name,"en"));
}
