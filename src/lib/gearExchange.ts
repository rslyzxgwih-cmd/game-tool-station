import { currencies, priceNumber, type Price } from "./weaponShelf";
import { quoteStatus, type Plan } from "./upgradePlan";

type Unit=Price["unit"];
export type Rates=Partial<Record<Unit,string>>;
const scale=BigInt(10000), zero=BigInt(0);
export function readValue(raw:string,rate=false){
  if(!raw.trim())return null;
  try {
    const n=priceNumber(raw);
    if(n===null || (rate && n===0))return null;
    return BigInt(Math.round(n*10000));
  }catch{return null;}
}

// 每项保留相同分母，先按精确值排序和求和，最后才四舍五入。
function display(n:bigint,d:bigint){
  const ticks=(n*scale+d/BigInt(2))/d;
  if(n>zero && ticks===zero)return "<0.0001";
  const digits=String(ticks%scale).padStart(4,"0").replace(/0+$/,"");
  return (ticks/scale).toLocaleString("en-US")+(digits?"."+digits:"");
}

export function exchange(plan:Plan,rates:Rates,to:Unit,now:number){
  const rate=(u:Unit)=>u===currencies[0]?scale:readValue(rates[u]??"",true);
  const target=rate(to);
  // 无目标汇率时只允许原币显示和零价，不能将其他通货当作等价。
  const denominator=scale*(target??scale);
  function convert(price:Price){
    const amount=readValue(price.amount);
    if(amount===null)return {value:null,label:price.amount.trim()?"Invalid price":"No price"};
    const source=rate(price.unit);
    if(amount!==zero && price.unit!==to && (target===null || source===null)){
      return {value:null,label:"Set rate for "+(target===null?to:price.unit)};
    }
    const value=amount===zero?zero:amount*(price.unit===to?(target??scale):source!);
    return {value,label:display(value,denominator)};
  }
  const rows=plan.items.filter(i=>!i.bought).map(item=>({
    item,...convert(item),due:quoteStatus(item,now).due
  })).sort((a,b)=>a.value===b.value?0:a.value===null?1:b.value===null?-1:a.value<b.value?-1:1);
  const missing=rows.filter(r=>r.value===null).length;
  const sum=rows.reduce((n,row)=>n+(row.value??zero),zero);
  return {convert,rows,missing,total:missing || !rows.length?null:display(sum,denominator)};
}
