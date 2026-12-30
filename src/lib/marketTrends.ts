import type { Quote } from "./market";
import { positive, stale, targetState } from "./marketBudget";

export const dayMs=86400000;

export function watchIds(raw:string|null):number[]{
  try{
    const ids=JSON.parse(raw||"[]");
    return Array.isArray(ids)?[...new Set<number>(ids.filter(id=>Number.isSafeInteger(id)&&id>0))]:[];
  }catch{return []}
}

// 取最近两天内覆盖数量最多的同一对相邻日，缺报价不按零计算。
export function dailyMovers(rows:Quote[],now:number){
  const windows=new Map<number,{row:Quote;change:number;price:number}[]>();
  for(const row of rows){
    for(const point of row.points){
      if(stale(point.time,now))continue;
      const previous=row.points.find(p=>p.time===point.time-dayMs);
      if(!previous || previous.price<=0 || point.price<=0)continue;
      const change=(point.price/previous.price-1)*100;
      if(!Number.isFinite(change))continue;
      const list=windows.get(point.time)??[];
      list.push({row,change,price:point.price});
      windows.set(point.time,list);
    }
  }
  const best=[...windows].sort(([a,x],[b,y])=>y.length-x.length||b-a)[0];
  if(!best)return null;
  const [end,list]=best;
  return {
    start:end-dayMs,end,count:list.length,
    gainers:list.filter(x=>x.change>0).sort((a,b)=>b.change-a.change).slice(0,5),
    losers:list.filter(x=>x.change<0).sort((a,b)=>a.change-b.change).slice(0,5)
  };
}

export function chartPoints(points:Quote["points"]){
  if(points.length<2)return [];
  const values=points.map(p=>p.price);
  const low=Math.min(...values),high=Math.max(...values);
  const span=points[points.length-1].time-points[0].time;
  if(span<=0)return [];
  return points.map((p,i)=>({
    ...p,x:8+264*(p.time-points[0].time)/span,
    y:high===low?40:72-64*(p.price-low)/(high-low),
    gap:i>0 && p.time-points[i-1].time>dayMs
  }));
}

export function watchSubtotal(rows:Quote[],targets:Record<number,string>,now:number){
  let priced=0, cost=0, capped=0, capUnits=0;
  for(const row of rows){
    const last=row.points.at(-1);
    if(last && !stale(last.time,now) && last.price>0 && Number.isFinite(last.price)){
      priced++;
      cost+=last.price;
    }
    if(positive(targets[row.id])){
      capped++;
      capUnits+=Math.round(Number(targets[row.id])*10000);
    }
  }
  return {priced,cost,capped,cap:capUnits/10000};
}

export function shoppingNote(rows:Quote[],targets:Record<number,string>,league:string,now:number){
  const lines:string[]=[];
  let total=0;
  for(const row of rows){
    const last=row.points.at(-1);
    if(!last || targetState(targets[row.id],last,now)!=="met")continue;
    total+=last.price;
    lines.push(row.name+" | "+Number(last.price.toPrecision(6))+" ex | target "+targets[row.id]+" ex | "+new Date(last.time).toISOString().slice(0,10));
  }
  if(!lines.length)return "";
  return [league+" · Reference prices (UTC)",...lines,"Estimated total · "+Number(total.toPrecision(6))+" ex"].join("\n");
}
