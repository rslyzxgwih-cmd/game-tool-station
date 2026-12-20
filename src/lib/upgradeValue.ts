import { priceNumber, type Comparison } from "./weaponShelf";
import { weaponDps } from "./weaponDps";
import { types } from "./resistances";
import { stats, type Totals, type compareGear } from "./gear";
import type { ResistanceResults } from "./swapReview";

export function savedDamage(row:Comparison){
  return {from:String(weaponDps(row.a)!.total),to:String(weaponDps(row.b)!.total),...row.price};
}

export function damageReturn(from:string,to:string,amount:string){
  const cost=priceNumber(amount);
  if(!from.trim() && !to.trim())return {cost,damage:null};
  if(!from.trim() || !to.trim())throw Error("Enter both weapon DPS values or leave both blank.");
  const a=priceNumber(from)!,b=priceNumber(to)!;
  const delta=(Math.round(b*10000)-Math.round(a*10000))/10000;
  return {cost,damage:{delta,percent:a>0?100*delta/a:null,rate:cost!==null && delta>0?cost/delta:null}};
}

// 属性需求按该等级各技能的最大需求计算，多个技能共享的缺口只算一次。
export function swapImpact(before:Totals|null,after:Totals|null,gear:ReturnType<typeof compareGear>|null,res:ResistanceResults){
  const lines:{label:string;delta:number;detail:string}[]=[];
  let checked=0,covered=0;
  if(before && after && gear){
    checked=gear.rows.filter(r=>r.state!=="future" && r.state!=="unknown").length;
    for(const k of stats){
      const a=Math.max(0,gear.target[k]-before[k]),b=Math.max(0,gear.target[k]-after[k]);
      if(a || b)lines.push({label:k+" gap",delta:a-b,detail:a+" → "+b+" missing"});
    }
  }
  types.forEach((type,i)=>{
    const r=res[i];
    if(r?.change===undefined)return;
    covered++;
    if(r.change || r.margin<0)lines.push({label:type,delta:r.change,detail:r.current+"% → "+r.effective+"%"+(r.margin<0?" · "+(-r.margin)+" below cap":"")});
  });
  return {lines,checked,covered,partial:!checked || checked!==gear?.rows.length || covered!==types.length,
    losses:lines.some(l=>l.delta<0)||!!gear?.rows.some(r=>r.worsening)};
}
