import { readValue, type Rates } from "./gearExchange";
import { currencies } from "./weaponShelf";

export const rateKey="poe2-gear-rates-v1";
export const rateUnits=currencies.slice(1);
export type Snapshot={at:number;rates:Rates};
type Store=Pick<Storage,"getItem"|"setItem"|"removeItem">;

export function cleanRates(input:Rates):Rates|null{
  if(!input || typeof input!=="object" || Array.isArray(input))return null;
  const rates:Rates={};
  for(const unit of rateUnits){
    const raw=input[unit];
    if(raw===undefined)continue;
    if(typeof raw!=="string" || raw.length>14)return null;
    if(!raw.trim())continue;
    if(readValue(raw,true)===null)return null;
    rates[unit]=raw.trim();
  }
  return Object.keys(rates).length?rates:null;
}
export function loadRates(store:Store):Snapshot[]{
  const raw=store.getItem(rateKey);
  if(raw===null)return [];
  const data=JSON.parse(raw);
  if(!Array.isArray(data)||data.length>6)throw Error("Invalid rate history");
  const times=new Set<number>();
  return data.map(row=>{
    const rates=cleanRates(row?.rates);
    if(!rates || !Number.isSafeInteger(row.at)||row.at<=0||row.at>8640000000000000||times.has(row.at))
      throw Error("Invalid rate snapshot");
    times.add(row.at);
    return {at:row.at,rates};
  });
}

// 每次从存储重读，避免用过时的标签页状态覆盖另一页新保存的比价。
export function saveRates(store:Store,input:Rates,at:number){
  const rates=cleanRates(input);
  if(!rates || !Number.isSafeInteger(at)||at<=0||at>8640000000000000)throw Error("Invalid rates");
  const previous=loadRates(store);
  if(previous.some(row=>row.at===at))throw Error("Duplicate time");
  const next=[{at,rates},...previous].slice(0,6);
  store.setItem(rateKey,JSON.stringify(next));
  return next;
}
export function removeRate(store:Store,at:number){
  const next=loadRates(store).filter(row=>row.at!==at);
  if(next.length)store.setItem(rateKey,JSON.stringify(next));
  else store.removeItem(rateKey);
  return next;
}
export function rateChange(value?:string,previous?:string){
  const a=readValue(value??"",true), b=readValue(previous??"",true);
  if(a===null || b===null)return "";
  if(a===b)return "Unchanged";
  const percent=Math.abs(Number(a-b)/Number(b))*100;
  return (a>b?"Up ":"Down ")+(percent<0.01?"<0.01":percent.toLocaleString("en-US",{maximumFractionDigits:2}))+"%";
}
