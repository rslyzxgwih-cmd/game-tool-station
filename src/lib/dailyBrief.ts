import type {Tracked} from "./gearHub";
import type {Sale} from "./rareSales";
import {proceeds,type portfolio} from "./portfolio";

export type Report=ReturnType<typeof portfolio>;
export function dailyBrief(gear:Tracked[],sales:Sale[],league:string,now:number,report?:Report){
  const day=(offset:number)=>new Date(now-offset*86400000).toISOString().slice(0,10);
  const today=day(0),yesterday=day(1);
  const sold=new Set(sales.map(s=>s.gearId));
  const due=gear.filter(g=>g.league===league&&g.stage==="Listed"&&!sold.has(g.id)&&g.since<today&&g.checked!==today)
    .sort((a,b)=>a.since.localeCompare(b.since));
  const income=(date:string)=>proceeds(sales.filter(s=>s.day===date),league,0,now);
  // 仅比较同一件装备相邻两天的参考价，持有数量取当前值。
  const movers=report?.holdings.filter(r=>r.daily!==null&&r.daily!==0)
    .sort((a,b)=>Math.abs(b.daily!)-Math.abs(a.daily!))??[];
  return {today,yesterday,due,current:income(today),previous:income(yesterday),mover:movers[0],
    crossed:report?.alerts.filter(a=>a.crossed)??[]};
}
