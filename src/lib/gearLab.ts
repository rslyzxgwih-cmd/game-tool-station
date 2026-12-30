import {review,analyze,keepVerdict,type Input,type Key} from "./rareAdvisor";
import type {summary} from "./rareSales";

// 明确标示的词缀等级和区间内位置是两件事，不能由数值反推游戏等级。
export function tiers(text:string){
  const rows:{line:string;tier?:string;position?:number}[]=[];
  let tier:string|undefined;
  for(const raw of text.split(/\r?\n/)){
    const line=raw.trim();
    if(!line||/^---/.test(line)){tier=undefined;continue}
    const tag=/\bTier\s*:\s*(\d{1,2})\b/i.exec(line);
    if(line.startsWith("{")){tier=tag?.[1];continue}
    const m=/^[+-]?(\d+(?:\.\d+)?)\((\d+(?:\.\d+)?)[-–—](\d+(?:\.\d+)?)\)/.exec(line);
    let position:number|undefined;
    if(m&&+m[3]>+m[2]&&+m[1]>=+m[2]&&+m[1]<=+m[3])position=Math.round(100*(+m[1]-+m[2])/(+m[3]-+m[2]));
    const rank=tag?.[1]??tier;
    if(rank||position!==undefined)rows.push({line,tier:rank,position});
  }
  return rows;
}
export function evidence(stats:ReturnType<typeof summary>,tier:string){
  if(!stats||stats.count<5||!stats.median)return null;
  const spread=(stats.high-stats.low)/stats.median;
  const strength=tier==="exact"&&stats.count>=15&&spread<=0.5?"Stronger":
    ["exact","similar"].includes(tier)&&stats.count>=8&&spread<=1?"Moderate":"Limited";
  return {strength,spread:Math.round(spread*100)};
}
export function craft(base:number,attempt:number,chance:number,cap:number,sale:number){
  if(![base,attempt,chance,cap,sale].every(v=>Number.isFinite(v)&&v>=0&&v<=1e9)||!Number.isInteger(cap)||cap<1||cap>10000||chance>100||chance<=0||sale<=0)return null;
  const p=chance/100;
  const success=-Math.expm1(cap*Math.log1p(-p)),expected=success/p;
  const spend=base+attempt*expected;
  return {success,expected,spend,max:base+cap*attempt,breakEven:spend/success,profit:success*sale-spend};
}
export function compareRoutes(amount:number,legs:number[][]){
  if(!Number.isSafeInteger(amount)||amount<1||amount>1e9||legs.length!==3||
    legs.some(pair=>pair.length!==2||pair.some(v=>!Number.isSafeInteger(v)||v<1||v>1e7)))return null;
  function trade(n:number,[give,get]:number[]){
    const out=Math.floor(n/give)*get;
    return {out,left:n%give};
  }
  const direct=trade(amount,legs[0]),first=trade(amount,legs[1]),second=trade(first.out,legs[2]);
  if(![direct.out,first.out,second.out].every(Number.isSafeInteger))return null;
  return {direct,first,second,difference:second.out-direct.out};
}
export function stash(raw:string,focus:Key,minimum:string){
  if(raw.length>320000)throw Error("Limit 320,000 characters.");
  const parts=raw.trim().split(/(?=^Item Class:)/im).filter(x=>x.trim());
  if(parts.length>50)throw Error("Use up to 50 items per batch.");
  return parts.map((text,i)=>{
    try{
      if(!/^Item Class:/i.test(text)||text.match(/^Rarity:/gim)?.length!==1)throw Error("Include one Item Class and Rarity per item.");
      const item=analyze(text);
      return {i,text:text.trim(),item,verdict:keepVerdict({item},focus,minimum)};
    }catch(e){return {i,text,error:e instanceof Error?e.message:"Invalid item"}}
  });
}
export function upgradeSet(rows:Input[],focus:Key,budget:string){
  if(rows.length>5||!/^\d{1,7}(\.\d{1,2})?$/.test(budget))return null;
  const candidates=rows.flatMap((row,i)=>{
    try{
      const {item,comparison:c}=review(row,focus,budget);
      if(!c||c.status!=="Eligible"||c.price===null)return [];
      return [{i,name:item.name,slot:item.slot.toLowerCase(),cost:Math.round(c.price*100),gain:c.gain}];
    }catch{return []}
  });
  let best={gain:0,cost:0,picks:[] as typeof candidates};
  for(let mask=1;mask<1<<candidates.length;mask++){
    const picks=candidates.filter((_,i)=>mask&(1<<i));
    if((focus==="DPS"&&picks.length>1)||new Set(picks.map(x=>x.slot)).size!==picks.length)continue;
    const cost=picks.reduce((n,x)=>n+x.cost,0),gain=picks.reduce((n,x)=>n+x.gain,0);
    if(cost<=Math.round(+budget*100)&&(gain>best.gain||gain===best.gain&&cost<best.cost))best={cost,gain,picks};
  }
  return best.picks.length?best:null;
}
