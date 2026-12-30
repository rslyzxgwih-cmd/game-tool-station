import type { Quote } from "./market";
import { positive,stale } from "./marketBudget";

export type Owned={id:number;name:string;qty:number;paid:string;sell?:string};
export const gearKey=(league:string,group:string)=>"poe2-market-gear-v1:"+JSON.stringify([league,group]);

export function validGear(item:Owned){
  return !!item && Number.isSafeInteger(item.id) && item.id>0 &&
    typeof item.name==="string" && !!item.name.trim() && item.name.length<=180 &&
    Number.isInteger(item.qty) && item.qty>=1 && item.qty<=999 &&
    (item.sell===undefined||positive(item.sell)) &&
    typeof item.paid==="string" && (item.paid==="" || /^\d{1,9}(\.\d{1,4})?$/.test(item.paid));
}

export function readGear(raw:string|null):Owned[]{
  if(raw===null)return [];
  const list=JSON.parse(raw);
  if(!Array.isArray(list)||!list.every(validGear)||new Set(list.map(x=>x.id)).size!==list.length)
    throw Error("Invalid gear data");
  return list;
}

export function gearReport(gear:Owned[],rows:Quote[],now:number){
  const quotes=new Map(rows.map(r=>[r.id,r]));
  let units=0,priced=0,compared=0,value=0,difference=0;
  const items=gear.map(item=>{
    const {qty,paid}=item;
    const row=quotes.get(item.id);
    const point=row?.name===item.name?row.points.at(-1):undefined;
    const recent=point && point.price>0 && Number.isFinite(point.price) && !stale(point.time,now)?point:undefined;
    const estimate=recent?recent.price*qty:null;
    const cost=paid===""?null:Number(paid)*qty;
    const gap=estimate!==null && cost!==null?estimate-cost:null;
    // 只在精确相隔一天时计算变化，不跨越缺失日期。
    const prior=recent?row?.points.find(p=>p.time===recent.time-86400000):undefined;
    const daily=recent && prior?(recent.price-prior.price)*qty:null;
    units+=qty;
    if(estimate!==null){priced+=qty;value+=estimate}
    if(gap!==null){compared+=qty;difference+=gap}
    return {item,estimate,cost,gap,daily,point};
  });
  return {items,units,priced,compared,value:priced?value:null,difference:compared?difference:null};
}
