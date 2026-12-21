import type { Character } from "./characters";
import type { Entry } from "./planner";
import { roadmap } from "./roadmap";
import { watchResults } from "./priceWatch";
import { resumeRanking } from "./rankingArchive";
import { currencies, priceNumber } from "./weaponShelf";
import { dueQuotes, nextUpgrade, reviewedCount, totals } from "./upgradePlan";

export type GearDestination="shopping"|"summary"|"quotes"|"gear"|"history"|"targets";
export type Destination=GearDestination|"goals"|"skills";

export function dashboardData(character:Character,index:Map<string,Entry>,now=Date.now()){
  const {goals,plans,shopping,rankings=[],loadouts=[],watches=[]}=character;
  const route=roadmap(index,plans,character.level);
  const results=watchResults(watches,rankings,loadouts);
  const met=results.filter(row=>row.hit);
  const ordered=[...rankings].sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.time-a.time);
  const resume=ordered.find(r=>!resumeRanking(r,loadouts).blocked);
  const balances=shopping?currencies.flatMap(unit=>{
    const items=shopping.items.filter(i=>i.unit===unit);
    const budget=priceNumber(shopping.budgets[unit]??"");
    if(!items.length && budget===null)return [];
    const {spent,unknown,balance}=totals(shopping,unit);
    // 已购价格缺失时不能给出可用余额，未购缺价只影响预计余额。
    const left=budget===null || items.some(i=>i.bought && !i.amount)?null:
      (Math.round(budget*10000)-Math.round(spent*10000))/10000;
    return [{unit,budget,left,pick:nextUpgrade(shopping,unit),after:unknown?null:balance,unknown}];
  }):[];
  return {
    done:goals.filter(g=>g.done).length,next:goals.find(g=>!g.done)?.text,
    missing:route.missing.length,groups:route.groups.length,nextLevel:route.future[0]?.target,
    review:shopping?.lastReview?{...shopping.lastReview,count:reviewedCount(shopping.lastReview)}:null,
    dueCount:shopping?dueQuotes(shopping,now).size:0,
    bought:shopping?.items.filter(i=>i.bought).length??0,items:shopping?.items.length??0,
    met:met.length,firstHit:met[0]?.w.item.name,unverified:results.filter(r=>r.reason).length,
    watchCount:watches.length,sets:loadouts.length,records:rankings.length,resume,balances
  };
}
