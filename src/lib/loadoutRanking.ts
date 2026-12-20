import { compareLoadouts, type Loadout } from "./loadouts";
import type { Entry } from "./planner";
import { damageReturn, swapImpact } from "./upgradeValue";
import { priceNumber } from "./weaponShelf";

export type Estimate={amount:string;dps:string};
export type SortMode="risk"|"cost"|"damage"|"rate";
export const loadoutKey=(l:Loadout)=>JSON.stringify([l.name,l.totals,l.resistances]);
export function resistanceChanges(b:Loadout,rows:ReturnType<typeof compareLoadouts>["resists"]){
  return rows?.map((r,i)=>({after:b.resistances![i].total,current:r.before,effective:r.after,
    change:r.delta,margin:r.margin,previous:b.resistances![i].total-r.oldCap}))??[];
}

// 先按玩家明确选择的条件筛选。缺失的价格或伤害不参与对应的数值排行。
export function rankLoadouts(base:Loadout,list:Loadout[],entries:Entry[],level:number,
  estimates:Map<string,Estimate>,start:string,budget:string,mode:SortMode,strict:boolean){
  const limit=priceNumber(budget),baseline=priceNumber(start);
  const rows=list.filter(item=>item.name!==base.name).map(item=>{
    const key=loadoutKey(item);
    const {amount,dps}=estimates.get(key)??{amount:"",dps:""};
    const {gear,resists}=compareLoadouts(base,item,entries,level);
    const impact=swapImpact(base.totals,item.totals,gear,resistanceChanges(item,resists));
    let cost:number|null=null,damage:ReturnType<typeof damageReturn>["damage"]=null;
    let invalid=false;
    try{
      cost=priceNumber(amount);
      if(priceNumber(dps)!==null && baseline!==null)damage=damageReturn(start,dps,amount).damage;
    }catch{invalid=true;}
    const risk=impact.losses || (damage!==null && damage.delta<0);
    const gaps=gear.rows.filter(r=>r.state==="short" || r.state==="lost").length;
    const tier=risk?2:impact.partial || !damage?1:0;
    return {key,item,amount,dps,cost,damage,invalid,impact,risk,gaps,tier,gained:gear.gained,lost:gear.lost};
  });
  const ranked=rows.filter(r=>!r.invalid && (!strict || r.tier===0) &&
    (limit===null || (r.cost!==null && r.cost<=limit)) &&
    (mode!=="cost" || r.cost!==null) && (mode!=="damage" || r.damage!==null) &&
    (mode!=="rate" || r.damage?.rate!=null));
  ranked.sort((a,b)=>{
    const price=(a.cost??Infinity)-(b.cost??Infinity);
    const gain=(b.damage?.delta??-Infinity)-(a.damage?.delta??-Infinity);
    const primary=mode==="rate"?a.damage!.rate!-b.damage!.rate!:mode==="damage"?gain:mode==="cost"?price:0;
    return primary || a.tier-b.tier || a.lost-b.lost || a.gaps-b.gaps || b.gained-a.gained ||
      gain || price || a.item.name.localeCompare(b.item.name,"en");
  });
  return {rows,ranked};
}
