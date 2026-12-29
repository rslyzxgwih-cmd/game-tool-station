import { quotesFrom } from "./market";

export const orbNames=["Exalted Orb","Divine Orb","Chaos Orb"] as const;
export type Orb=typeof orbNames[number];
export type Rates={time:number; values:Record<Orb,number>};
export const budgetKey="poe2-market-budget-v1";
export type Budget={league:string;amount:string;time:number};
export const stale=(time:number,now=Date.now())=>now-time>48*3600000 || time>now;

export function ratesFrom(items:unknown,now:number):Rates|null{
  if(!Array.isArray(items))return null;
  const all=quotesFrom(items.filter(x=>x && x.CategoryApiId==="currency").map(x=>({
    UniqueItemId:x.CurrencyItemId,Name:x.Text,PriceLogs:x.PriceLogs
  })),now);
  const [ex,divine,chaos]=orbNames.map(name=>all.find(x=>x.name===name)?.points??[]);
  for(const p of [...ex].reverse()){
    const d=divine.find(v=>v.time===p.time),c=chaos.find(v=>v.time===p.time);
    if(p.price===1 && d && c)return {time:p.time,values:{"Exalted Orb":1,"Divine Orb":d.price,"Chaos Orb":c.price}};
  }
  return null;
}

export function positive(raw:unknown){
  return typeof raw==="string" && /^\d{1,9}(\.\d{1,4})?$/.test(raw) && Number(raw)>0;
}

export function convert(raw:string,unit:Orb,to:Orb,rates:Rates){
  if(!positive(raw))return null;
  if(unit===to)return Number(raw);
  const value=Number(raw)*rates.values[unit]/rates.values[to];
  return Number.isFinite(value) && value>0 ? value:null;
}

export function readBudget(raw:unknown,now=Date.now()):Budget|null{
  if(!raw || typeof raw!=="object")return null;
  const b=raw as Budget;
  return typeof b.league==="string" && b.league.length>0 && b.league.length<=100 &&
    positive(b.amount) && Number.isSafeInteger(b.time) && b.time>0 && b.time<=now ?
    {league:b.league,amount:b.amount,time:b.time}:null;
}

export function targetState(raw:string,point?:{price:number;time:number},now=Date.now()){
  if(!positive(raw))return "invalid";
  if(!point || stale(point.time,now))return "review";
  return point.price<=Number(raw)?"met":"above";
}
