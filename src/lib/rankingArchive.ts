import type { PriceWatch } from "./priceWatch";
import { currencies, priceNumber, type Price } from "./weaponShelf";
import { loadoutKey, type SortMode } from "./loadoutRanking";
import { readLoadouts, type Loadout } from "./loadouts";

type Money=Partial<Record<Price["unit"],string>>;
export type RankingRecord={
  title:string;time:number;pinned:boolean;base:Loadout;selected?:string;start:string;unit:Price["unit"];
  mode:SortMode;strict:boolean;budgets:Money;
  rows:{item:Loadout;dps:string;prices:Money}[];
};
export type RankingArchive={watches:PriceWatch[];saveWatches:(watches:PriceWatch[])=>void;records:RankingRecord[];update:(records:RankingRecord[])=>void};
export const maxRecords=10;
function numberText(s:string){
  if(typeof s!=="string"||s.length>24)throw Error("Invalid estimate");
  priceNumber(s);
  return s.trim();
}
function money(input:Money){
  if(!input || typeof input!=="object" || Array.isArray(input))throw Error("Invalid quotes");
  const result:Money={};
  for(const unit of currencies){
    const value=numberText(input[unit]===undefined?"":input[unit]);
    if(value)result[unit]=value;
  }
  return result;
}
// 只存对比依据，避免把单件试算草稿复制进每条历史记录。
function identity(item:Loadout):Loadout{
  const {name,totals,resistances}=item;
  return {name,totals,resistances};
}
export function readRankings(input:unknown):RankingRecord[]{
  if(!Array.isArray(input) || input.length>maxRecords)throw Error("Invalid ranking archive");
  const times=new Set<number>();
  return input.map((r:RankingRecord)=>{
    if(typeof r.title!=="string" || !r.title.trim() || r.title.length>40 ||
      !Number.isSafeInteger(r.time) || r.time<1 || r.time>8640000000000000 || times.has(r.time) ||
      typeof r.pinned!=="boolean" || typeof r.strict!=="boolean" ||
      !currencies.includes(r.unit) || !["risk","damage","cost","rate"].includes(r.mode) ||
      !Array.isArray(r.rows) || !r.rows.length)throw Error("Invalid ranking");
    times.add(r.time);
    const [base,...others]=readLoadouts([identity(r.base),...r.rows.map(row=>identity(row.item))]);
    if(r.selected!==undefined && !others.some(item=>item.name===r.selected))throw Error("Invalid selection");
    return {...(r.selected?{selected:r.selected}:{}),title:r.title.trim(),time:r.time,pinned:r.pinned,base,start:numberText(r.start),
      unit:r.unit,mode:r.mode,strict:r.strict,budgets:money(r.budgets),
      rows:r.rows.map((row,i)=>({item:others[i],dps:numberText(row.dps),prices:money(row.prices)}))};
  });
}

export function resumeRanking(record:RankingRecord,list:Loadout[]){
  const present=new Set(list.map(loadoutKey));
  const rows=record.rows.filter(row=>present.has(loadoutKey(row.item)));
  const skipped=record.rows.filter(row=>!present.has(loadoutKey(row.item))).map(row=>row.item.name);
  const blocked=!present.has(loadoutKey(record.base))?"Baseline changed or missing":
    !rows.length?"No matching alternatives":"";
  const scores=new Map<string,string>(),prices=new Map<string,string>();
  if(!blocked)for(const row of rows){
    const key=loadoutKey(row.item);
    scores.set(key,row.dps);
    for(const unit of currencies)if(row.prices[unit])prices.set(unit+key,row.prices[unit]);
  }
  return {scores,prices,skipped,blocked,first:rows.find(row=>row.item.name===record.selected)?.item.name??rows[0]?.item.name};
}
