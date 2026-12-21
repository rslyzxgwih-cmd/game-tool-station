import { currencies, nameId, priceNumber, type Price } from "./weaponShelf";

export const listKey="poe2-upgrades-v1";
export const priorities=["Essential","Standard","Optional"] as const;
export type Target=Price & {priority?:typeof priorities[number];name:string; bought:boolean};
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
    const {name,unit,bought,priority}=item;
    if(priority!==undefined && !priorities.includes(priority))throw Error("Invalid priority");
    if(typeof name!=="string"||name.length>60||!nameId(name)||used.has(nameId(name))||
      !currencies.includes(unit)||typeof bought!=="boolean")throw Error("Invalid item");
    used.add(nameId(name));
    return {name:name.trim(),unit,bought,amount:amount(item.amount),...(priority?{priority}:{})};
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

// 只对未购项排序。缺价会阻断本项和后续余额，不把未知金额当成零。
export function upgradeQueue(plan:Plan,unit:Price["unit"]) {
  const rows=plan.items.filter(i=>i.unit===unit);
  const receipt=rows.find(i=>i.bought && priceNumber(i.amount)===null);
  const rank=(i:Target)=>priorities.indexOf(i.priority??"Standard");
  const pending=rows.filter(i=>!i.bought).sort((a,b)=>rank(a)-rank(b)||
    (priceNumber(a.amount)??Infinity)-(priceNumber(b.amount)??Infinity)||a.name.localeCompare(b.name,"en"));
  const budget=priceNumber(plan.budgets[unit]??"");
  let ticks=budget===null || receipt ? null : Math.round(budget*10000)-Math.round(totals(plan,unit).spent*10000);
  const steps=pending.map(item=>{
    const cost=priceNumber(item.amount);
    if (ticks===null || cost===null) ticks=null;
    else ticks-=Math.round(cost*10000);
    return {item,remaining:ticks===null?null:ticks/10000};
  });
  return {receipt,steps};
}

export function nextUpgrade(plan:Plan,unit:Price["unit"]){
  const {receipt,steps}=upgradeQueue(plan,unit);
  if(!steps.length)return null;
  if(receipt)return {kind:"receipt" as const,item:receipt};
  const {item,remaining}=steps[0];
  if(priceNumber(item.amount)===null)return {kind:"quote" as const,item};
  if(remaining===null)return {kind:"budget" as const,item};
  return {kind:remaining<0?"save" as const:"ready" as const,item,remaining};
}

// 批量报价只覆盖未购项。任一输入无效时不生成可保存的方案。
export function reviewPrices(plan:Plan, drafts:ReadonlyMap<string,string>){
  const invalid=new Set<string>();
  const changes=new Map<string,number|null>();
  const items=plan.items.map(item=>{
    const raw=drafts.get(item.name);
    if(item.bought || raw===undefined)return item;
    try{
      const value=amount(raw);
      const cost=priceNumber(value);
      const before=priceNumber(item.amount);
      if(cost===before)return item;
      if(cost===null)throw Error("Missing cost");
      changes.set(item.name,before===null?null:(Math.round(cost*10000)-Math.round(before*10000))/10000);
      return {...item,amount:value};
    }catch{
      invalid.add(item.name);
      return item;
    }
  });
  return {invalid,changes,preview:invalid.size?null:{...plan,items}};
}
