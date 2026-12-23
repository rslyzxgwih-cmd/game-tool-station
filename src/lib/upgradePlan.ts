import { currencies, nameId, priceNumber, type Price } from "./weaponShelf";

export const listKey="poe2-upgrades-v1";
export const priorities=["Essential","Standard","Optional"] as const;
type Quote={amount:string;at:number|null};
export const quoteLimit=6;
export type Target=Price & {paid?:string;buyAt?:string;quotes?:Quote[];priority?:typeof priorities[number];name:string; bought:boolean};
export type LastReview={at:number;impacts:QuoteImpact[]};
export type Plan={lastReview?:LastReview;items:Target[]; budgets:Partial<Record<Price["unit"],string>>};

function amount(value:string){
  if(typeof value!=="string" || value.length>24)throw Error("Invalid amount");
  priceNumber(value);
  return value.trim();
}
function readQuotes(item:Target):Quote[]|undefined{
  if(item.quotes===undefined)return;
  if(!Array.isArray(item.quotes)||!item.quotes.length||item.quotes.length>quoteLimit)throw Error("Invalid quotes");
  const size=item.quotes.length;
  const quotes=item.quotes.map((q,i)=>{
    const value=amount(q.amount);
    if(!value || (q.at===null ? i===0 || i!==size-1 :
      !Number.isSafeInteger(q.at)||q.at<=0||q.at>8640000000000000))throw Error("Invalid quote");
    return {amount:value,at:q.at};
  });
  if(priceNumber(quotes[0].amount)!==priceNumber(item.amount))throw Error("Price mismatch");
  return quotes;
}

// 不给旧存档补造时间。更换目标或通货时不沿用旧报价。
export function recordQuote(previous:Target|undefined,target:Target,at:number,confirm=false):Target{
  const clean={...target,amount:target.amount.trim()};
  delete clean.quotes;
  delete clean.paid;
  const old=previous && previous.unit===target.unit && nameId(previous.name)===nameId(target.name)?previous:undefined;
  // 成交价单独保存，撤销已购时回到原报价。空字符串表示成交价待补。
  if(target.bought && old?.bought && old.quotes){
    return {...clean,amount:old.amount,quotes:old.quotes,paid:clean.amount};
  }
  if(!clean.amount)return clean;
  const same=old && priceNumber(old.amount)===priceNumber(clean.amount);
  if((same && !confirm) || target.bought){
    return same && old.quotes?{...clean,quotes:old.quotes}:clean;
  }
  const history=old?.quotes??(old?.amount && !same?[{amount:old.amount,at:null}]:[]);
  return {...clean,quotes:[{amount:clean.amount,at},...history].slice(0,quoteLimit)};
}

export function weaponTarget(name:string,price:Price,now=Date.now()):Target{
  const target={name,unit:price.unit,amount:price.amount.trim(),bought:false};
  const at=price.quotedAt;
  return at!==undefined && Number.isSafeInteger(at) && at>0 && at<=now
    ? recordQuote(undefined,target,at) : target;
}

// 比较相邻两次保存的报价。旧的降价记录仍可查看，复查状态独立判断。
function lastQuoteChange(item:Target){
  const previous=item.quotes?.[1];
  if(!previous || !item.amount)return null;
  return (ticks(Number(item.amount))-ticks(Number(previous.amount)))/10000;
}

export function quoteStatus(item:Target,now:number){
  const latest=item.quotes?.[0]?.at;
  const days=latest && latest<=now?Math.floor((now-latest)/86400000):null;
  const delta=lastQuoteChange(item);
  return {days,delta,due:!item.bought && (days===null || days>=7)};
}

// 目标价只和未过期的同通货手动报价比较。零是有效价格。
export function buyStatus(item:Target,now:number){
  if(item.bought || !item.buyAt)return null;
  const cost=priceNumber(item.amount);
  const limit=priceNumber(item.buyAt);
  if(limit===null)return null;
  if(cost===null || quoteStatus(item,now).due)return {limit,met:false,gap:null};
  const gap=(ticks(cost)-ticks(limit))/10000;
  return {limit,met:gap<=0,gap};
}

export function dueQuotes(plan:Plan,now:number){
  return new Set(plan.items.filter(item=>quoteStatus(item,now).due).map(item=>item.name));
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
    const quotes=readQuotes(item);
    let buyAt="";
    // 可选提醒损坏时保留其他装备、报价和预算。
    try{if(item.buyAt!==undefined)buyAt=amount(item.buyAt);}catch{buyAt="";}
    const paid=bought && item.paid!==undefined?amount(item.paid):undefined;
    return {name:name.trim(),unit,bought,amount:amount(item.amount),...(paid!==undefined?{paid}:{}),...(buyAt?{buyAt}:{}),...(priority?{priority}:{}),...(quotes?{quotes}:{})};
  });
  const lastReview=readLastReview(data.lastReview);
  return {items,budgets,...(lastReview?{lastReview}:{})};
}

export function savePlan(storage:Storage,previous:Plan,next:Plan){
  const current=readPlan(storage.getItem(listKey));
  if(JSON.stringify(current)!==JSON.stringify(previous))throw Error("List changed");
  const clean=readPlan(JSON.stringify(next));
  storage.setItem(listKey,JSON.stringify(clean));
  return clean;
}

// 按万分之一通货累加，避免小数相减留下虚假缺口。
const ticks=(v:number)=>Math.round(v*10000);

// 旧报价可能没有日期，横轴按记录顺序排列，不推算时间间隔。
export function quoteTrend(item:Target){
  const history=[...(item.quotes??[])].reverse();
  if(!history.length)return null;
  const values=history.map(q=>ticks(Number(q.amount)));
  const low=Math.min(...values),high=Math.max(...values);
  const latest=values[values.length-1];
  const points=history.map((q,i)=>({
    change:(latest-values[i])/10000,
    percent:values[i]===0?null:100*(latest-values[i])/values[i],
    at:q.at,aboveLow:(values[i]-low)/10000,amount:values[i]/10000,lowest:values[i]===low,
    x:history.length===1?50:100*i/(history.length-1),
    y:high===low?50:100*(high-values[i])/(high-low)
  }));
  return {points,low:low/10000,high:high/10000,aboveLow:(values[values.length-1]-low)/10000};
}

export function itemCost(item:Target){
  return item.bought?item.paid??item.amount:item.amount;
}

// 只统计当前清单，按通货分别计算，避免把缺价或没有对照的项目当作节省。
export function purchaseStats(plan:Plan){
  return currencies.flatMap(unit=>{
    const items=plan.items.filter(i=>i.bought && i.unit===unit);
    if(!items.length)return [];
    let spent=0,missing=0,net=0;
    const comparisons=[];
    for(const item of items){
      const cost=priceNumber(itemCost(item));
      if(cost===null){missing++;continue;}
      spent+=ticks(cost);
      const first=item.quotes?.at(-1);
      if(!first || (item.quotes?.length===1 && priceNumber(item.amount)===cost))continue;
      const base=Number(first.amount);
      const change=ticks(base)-ticks(cost);
      net+=change;
      comparisons.push({name:item.name,base,cost,change:change/10000});
    }
    return [{unit,count:items.length,spent:spent/10000,missing,net:net/10000,comparisons}];
  });
}

export function totals(plan:Plan,unit:Price["unit"]){
  const budget=priceNumber(plan.budgets[unit]??"");
  let spent=0,planned=0,unknown=0;
  for(const item of plan.items){
    if(item.unit!==unit)continue;
    const cost=priceNumber(itemCost(item));
    if(cost===null)unknown++;
    else if(item.bought)spent+=ticks(cost);
    else planned+=ticks(cost);
  }
  return {spent:spent/10000,planned:planned/10000,unknown,
    balance:budget===null?null:(ticks(budget)-spent-planned)/10000};
}

// 同一优先级内，每选一件就用剩余预算重新判断。不同通货不混算。
export function upgradeQueue(plan:Plan,unit:Price["unit"],now=Date.now()) {
  const rows=plan.items.filter(i=>i.unit===unit);
  const receipt=rows.find(i=>i.bought && priceNumber(itemCost(i))===null);
  const budget=priceNumber(plan.budgets[unit]??"");
  let left=budget===null || receipt ? null : ticks(budget)-ticks(totals(plan,unit).spent);
  const pending=rows.filter(i=>!i.bought).map(item=>{
    const cost=priceNumber(item.amount);
    const target=buyStatus(item,now);
    const trend=quoteTrend(item);
    const low=!!trend && trend.high>trend.low && trend.aboveLow===0;
    const due=quoteStatus(item,now).due;
    const waiting=!!target && !target.met && !due;
    const tier=priorities.indexOf(item.priority??"Standard");
    const reason=target?.met?"target" as const:low?"low" as const:"cost" as const;
    return {item,cost:cost===null?null:ticks(cost),tier,due,waiting,reason,target};
  });
  type Candidate=typeof pending[number];
  function rank(row:Candidate){
    if(row.cost===null)return 6;
    if(row.due)return 5;
    if(row.waiting)return 4;
    if(left===null || row.cost>left)return 3;
    return row.reason==="target"?0:row.reason==="low"?1:2;
  }
  const steps=[];
  while(pending.length){
    pending.sort((a,b)=>a.tier-b.tier || rank(a)-rank(b) ||
      (a.cost??Infinity)-(b.cost??Infinity) || a.item.name.localeCompare(b.item.name,"en"));
    const {item,cost,due,waiting,reason,target}=pending.shift()!;
    if(left===null || cost===null)left=null;
    else left-=cost;
    steps.push({item,remaining:left===null?null:left/10000,due,waiting,reason,target});
  }
  return {receipt,steps};
}

export function nextUpgrade(plan:Plan,unit:Price["unit"],now=Date.now()){
  const {receipt,steps}=upgradeQueue(plan,unit,now);
  if(!steps.length)return null;
  if(receipt)return {kind:"receipt" as const,item:receipt};
  const {item,remaining,due,waiting,reason,target}=steps[0];
  if(priceNumber(item.amount)===null)return {kind:"quote" as const,item};
  if(due)return {kind:"refresh" as const,item,remaining};
  if(waiting && target?.gap!=null)return {kind:"wait" as const,item,gap:target.gap};
  if(remaining===null)return {kind:"budget" as const,item};
  return {kind:remaining<0?"save" as const:"ready" as const,item,remaining,reason};
}

// 首次报价没有对照价，单列金额。仅对同通货、已知前后报价的本轮复查项计算涨跌。
function quoteImpacts(plan:Plan,changes:ReadonlyMap<string,number|null>){
  return currencies.flatMap(unit=>{
    let before=0,after=0,newCost=0,added=0,lower=0,higher=0,same=0;
    for(const item of plan.items){
      if(item.unit!==unit || item.bought)continue;
      const change=changes.get(item.name);
      if(change===undefined)continue;
      const cost=ticks(Number(item.amount));
      if(change===null){
        newCost+=cost;
        added++;
        continue;
      }
      before+=cost-ticks(change);
      after+=cost;
      if(change>0)higher++;
      else if(change<0)lower++;
      else same++;
    }
    if(!added && !lower && !higher && !same)return [];
    return [{unit,before:before/10000,after:after/10000,delta:(after-before)/10000,
      lower,higher,same,added,newCost:newCost/10000}];
  });
}

export type QuoteImpact=ReturnType<typeof quoteImpacts>[number];

// 摘要独立于单件报价历史。损坏的可选摘要不影响清单或角色恢复。
function readLastReview(value:LastReview|undefined):LastReview|undefined{
  if(!value || !Number.isSafeInteger(value.at) || value.at<=0 || value.at>8640000000000000 ||
    !Array.isArray(value.impacts) || !value.impacts.length || value.impacts.length>currencies.length)return;
  const impacts:QuoteImpact[]=[];
  let count=0;
  for(const row of value.impacts){
    if(!row || !currencies.includes(row.unit) || impacts.some(r=>r.unit===row.unit))return;
    const {unit,before,after,lower,higher,same,added,newCost}=row;
    if(![lower,higher,same,added].every(n=>Number.isInteger(n)&&n>=0&&n<=50))return;
    const compared=lower+higher+same;
    count+=compared+added;
    if((!compared && !added) || count>50)return;
    const valid=(cost:number,n:number)=>Number.isFinite(cost) && cost>=0 &&
      ticks(cost)<=9999999999999*n && ticks(cost)/10000===cost;
    if(!valid(before,compared)||!valid(after,compared)||!valid(newCost,added))return;
    const delta=(ticks(after)-ticks(before))/10000;
    if((!higher && delta>0)||(!lower && delta<0)||(delta===0 && Boolean(higher)!==Boolean(lower)))return;
    impacts.push({unit,before,after,delta,lower,higher,same,added,newCost});
  }
  return {at:value.at,impacts};
}

export function reviewedCount(review:LastReview){
  return review.impacts.reduce((sum,row)=>sum+row.lower+row.higher+row.same+row.added,0);
}

// 批量报价只覆盖未购项。任一输入无效时不生成可保存的方案。
export function reviewPrices(plan:Plan, drafts:ReadonlyMap<string,string>,confirmed:ReadonlySet<string>=new Set(),at=Date.now()){
  const invalid=new Set<string>();
  const changes=new Map<string,number|null>();
  const items=plan.items.map(item=>{
    const confirm=confirmed.has(item.name) && !!item.amount;
    const raw=drafts.get(item.name)??(confirm?item.amount:undefined);
    if(item.bought || raw===undefined)return item;
    try{
      const value=amount(raw);
      const cost=priceNumber(value);
      const before=priceNumber(item.amount);
      if(cost===before && !confirm)return item;
      if(cost===null)throw Error("Missing cost");
      changes.set(item.name,before===null?null:(Math.round(cost*10000)-Math.round(before*10000))/10000);
      return recordQuote(item,{...item,amount:value},at,confirm);
    }catch{
      invalid.add(item.name);
      return item;
    }
  });
  const preview=invalid.size?null:{...plan,items};
  const impacts=preview?quoteImpacts(preview,changes):[];
  if(preview && impacts.length)preview.lastReview={at,impacts};
  return {invalid,changes,preview,impacts};
}

// 只比较同一件待购装备的原币报价，不把换算汇率变化当降价。
export function freshDrops(plan:Plan,now:number){
  return shoppingRows(plan,"Price drops",now).filter(item=>!quoteStatus(item,now).due);
}

export const shoppingViews=["All","Pending","Price drops","Target met","Affordable","Unpriced","Bought"] as const;
export function shoppingRows(plan:Plan,view:typeof shoppingViews[number],now=Date.now()){
  return plan.items.filter(item=>{
    if(view==="All")return true;
    if(view==="Bought")return item.bought;
    if(item.bought)return false;
    if(view==="Affordable"){
      const budget=priceNumber(plan.budgets[item.unit]??"");
      const cost=priceNumber(item.amount);
      if(budget===null || cost===null || quoteStatus(item,now).due)return false;
      if(plan.items.some(i=>i.unit===item.unit && i.bought && priceNumber(itemCost(i))===null))return false;
      return ticks(cost)<=ticks(budget)-ticks(totals(plan,item.unit).spent);
    }
    if(view==="Target met")return buyStatus(item,now)?.met===true;
    if(view==="Price drops")return (lastQuoteChange(item)??0)<0;
    return view==="Pending" || !item.amount;
  });
}

// 组合试算只扣除已购实付和本次入选项，不沿用采购顺序中尚未成交的开销。
export function purchaseBasket(plan:Plan,unit:Price["unit"],now:number,reserve="",mode:"priority"|"quantity"="priority"){
  const rows=plan.items.filter(item=>item.unit===unit);
  const pending=rows.filter(item=>!item.bought);
  const receipt=rows.find(item=>item.bought && priceNumber(itemCost(item))===null);
  const budget=priceNumber(plan.budgets[unit]??"");
  if(receipt)return {blocked:"receipt" as const,name:receipt.name};
  if(budget===null)return {blocked:"budget" as const};
  let held:number;
  try{held=ticks(priceNumber(reserve)??0);}catch{return {blocked:"invalid" as const};}
  const spent=ticks(totals(plan,unit).spent);
  const available=ticks(budget)-spent-held;
  if(available<0)return {blocked:"short" as const,short:-available/10000};
  const excluded:{item:Target;reason:"price"|"old"|"target"|"funds"}[]=[];
  const candidates:{item:Target;cost:number;tier:number}[]=[];
  for(const item of pending){
    const cost=priceNumber(item.amount);
    if(cost===null)excluded.push({item,reason:"price"});
    else if(quoteStatus(item,now).due)excluded.push({item,reason:"old"});
    else if(buyStatus(item,now)?.met===false)excluded.push({item,reason:"target"});
    else candidates.push({item,cost:ticks(cost),tier:priorities.indexOf(item.priority??"Standard")});
  }
  // 同级先选最便宜的 k 件能以最小成本达到该级的最大件数，为下一级留出最多预算。
  candidates.sort((a,b)=>(mode==="priority"?a.tier-b.tier || a.cost-b.cost:a.cost-b.cost || a.tier-b.tier)
    || a.item.name.localeCompare(b.item.name,"en"));
  let left=available;
  const selected:Target[]=[];
  for(const row of candidates){
    if(row.cost<=left){selected.push(row.item);left-=row.cost;}
    else excluded.push({item:row.item,reason:"funds"});
  }
  return {blocked:null,selected,excluded,spent:spent/10000,available:available/10000,
    cost:(available-left)/10000,left:left/10000,held:held/10000};
}
