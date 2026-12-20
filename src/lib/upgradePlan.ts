import { currencies, nameId, priceNumber, type Price } from "./weaponShelf";

export const listKey="poe2-upgrades-v1";
export type Target=Price & {name:string; bought:boolean};
export type Plan={items:Target[]; budgets:Partial<Record<Price["unit"],string>>};

function amount(value:string){
  if(typeof value!=="string" || value.length>24)throw Error("Invalid amount");
  priceNumber(value);
  return value.trim();
}
export function readPlan(raw:string|null):Plan{
  if(raw===null)return {items:[],budgets:{}};
  const data=JSON.parse(raw);
  if(!Array.isArray(data?.items)||data.items.length>50||!data.budgets||
    typeof data.budgets!=="object"||Array.isArray(data.budgets))throw Error("Invalid list");
  const budgets:Plan["budgets"]={};
  for(const unit of currencies)if(unit in data.budgets)budgets[unit]=amount(data.budgets[unit]);
  const used=new Set<string>();
  const items=data.items.map((item:Target)=>{
    const {name,unit,bought}=item;
    if(typeof name!=="string"||name.length>60||!nameId(name)||used.has(nameId(name))||
      !currencies.includes(unit)||typeof bought!=="boolean")throw Error("Invalid item");
    used.add(nameId(name));
    return {name:name.trim(),unit,bought,amount:amount(item.amount)};
  });
  return {items,budgets};
}

export function savePlan(storage:Storage,previous:Plan,next:Plan){
  const current=readPlan(storage.getItem(listKey));
  if(JSON.stringify(current)!==JSON.stringify(previous))throw Error("List changed");
  const clean=readPlan(JSON.stringify(next));
  storage.setItem(listKey,JSON.stringify(clean));
  return clean;
}

export function totals(plan:Plan,unit:Price["unit"]){
  // 按万分之一通货累加，避免小数相减留下虚假缺口。
  const ticks=(v:number)=>Math.round(v*10000);
  const budget=priceNumber(plan.budgets[unit]??"");
  let spent=0,planned=0,unknown=0;
  for(const item of plan.items){
    if(item.unit!==unit)continue;
    const cost=priceNumber(item.amount);
    if(cost===null)unknown++;
    else if(item.bought)spent+=ticks(cost);
    else planned+=ticks(cost);
  }
  return {spent:spent/10000,planned:planned/10000,unknown,
    balance:budget===null?null:(ticks(budget)-spent-planned)/10000};
}
