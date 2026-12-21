import type { Character } from "./characters";
import type { Entry } from "./planner";
import { roadmap } from "./roadmap";
import { watchResults } from "./priceWatch";
import { resumeRanking } from "./rankingArchive";
import { currencies, priceNumber } from "./weaponShelf";
import { purchaseStats, dueQuotes, nextUpgrade, quoteStatus, reviewedCount, totals, upgradeQueue } from "./upgradePlan";

export type GearDestination="shopping"|"summary"|"quotes"|"gear"|"history"|"targets";
export type Destination=GearDestination|"goals"|"skills";

export function dashboardData(character:Character,index:Map<string,Entry>,now=Date.now()){
  const {goals,plans,shopping,rankings=[],loadouts=[],watches=[]}=character;
  const route=roadmap(index,plans,character.level);
  const results=watchResults(watches,rankings,loadouts);
  const met=results.filter(row=>row.hit);
  const ordered=[...rankings].sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.time-a.time);
  const resume=ordered.find(r=>!resumeRanking(r,loadouts).blocked);
  // 沿用购买顺序扣减预算，各通货独立计算。只比较相邻的两次个人报价。
  const purchases=shopping?purchaseStats(shopping):[];
  const balances=shopping?currencies.flatMap(unit=>{
    const budget=priceNumber(shopping.budgets[unit]??"");
    const paid=purchases.find(row=>row.unit===unit);
    const {steps,receipt}=upgradeQueue(shopping,unit,now);
    if(!steps.length && !paid && budget===null)return [];
    const {spent,planned,unknown,balance}=totals(shopping,unit);
    // 缺少成交价会影响当前和预计余额，缺少待购报价只影响预计余额。
    const left=budget===null || receipt?null:
      (Math.round(budget*10000)-Math.round(spent*10000))/10000;
    return [{unit,budget,spent,planned,paid,steps,receipt,left,
      pick:nextUpgrade(shopping,unit,now),after:unknown?null:balance,unknown}];
  }):[];
  const drops=balances.flatMap(({unit,steps,receipt,budget})=>{
    return steps.flatMap(({item,remaining})=>{
      const {days,delta,due}=quoteStatus(item,now);
      const [latest,previous]=item.quotes??[];
      if(due || days===null || delta===null || delta>=0 || !previous || latest?.at==null ||
        (previous.at!==null && previous.at>latest.at))return [];
      const missing=receipt?"Check purchase cost":budget===null?"Set budget":"Check earlier prices";
      return [{name:item.name,unit,days,previous:Number(previous.amount),cost:Number(item.amount),
        saving:-delta,remaining,missing}];
    });
  });
  return {
    done:goals.filter(g=>g.done).length,next:goals.find(g=>!g.done)?.text,
    missing:route.missing.length,groups:route.groups.length,nextLevel:route.future[0]?.target,
    buyHits:balances.flatMap(row=>row.steps.filter(step=>step.target?.met).map(step=>step.item)),
    drops,
    review:shopping?.lastReview?{...shopping.lastReview,count:reviewedCount(shopping.lastReview)}:null,
    dueCount:shopping?dueQuotes(shopping,now).size:0,
    bought:shopping?.items.filter(i=>i.bought).length??0,items:shopping?.items.length??0,
    met:met.length,firstHit:met[0]?.w.item.name,unverified:results.filter(r=>r.reason).length,
    watchCount:watches.length,sets:loadouts.length,records:rankings.length,resume,balances
  };
}
