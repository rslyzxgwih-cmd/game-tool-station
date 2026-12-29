import { dueQuotes, readPlan } from "./upgradePlan";
import { readLoadouts } from "./loadouts";
import { readRankings } from "./rankingArchive";
import { readWatches,watchResults } from "./priceWatch";
import type { Character } from "./characters";

export type HomeSummary={
  name:string;level:number;done:number;goals:number;skills:number;loadouts:number;hasGear:boolean;pending:number;due:number;hits:number;plans:number;
};

// 首页只读当前角色，完整技能库的校验与旧版迁移留给规划页。
export function homeProgress(raw:string|null,legacy:string|null,now=Date.now()):HomeSummary|null{
  try{
    if(raw===null){
      const old=JSON.parse(legacy??"[]");
      if(!Array.isArray(old)||!old.length||!old.every(p=>typeof p?.slug==="string" && Array.isArray(p.found)))return null;
      return {name:"Original checklist",level:1,done:0,goals:0,skills:old.length,loadouts:0,hasGear:false,pending:0,due:0,hits:0,plans:0};
    }
    const data=JSON.parse(raw);
    if(data?.version!==2||!Array.isArray(data.characters)||!Number.isInteger(data.active))return null;
    const c:Character=data.characters[data.active];
    if(!c||typeof c.name!=="string"||!c.name.trim()||c.name.length>32||!Number.isInteger(c.level)||c.level<1||c.level>100||
      !Array.isArray(c.goals)||!c.goals.every(g=>typeof g?.done==="boolean"&&typeof g.text==="string")||
      !Array.isArray(c.plans)||!c.plans.every(p=>typeof p?.slug==="string"&&Array.isArray(p.found)))return null;
    const sets=readLoadouts(c.loadouts??[]),plans=readRankings(c.rankings??[]),watches=readWatches(c.watches??[]);
    const shopping=readPlan(c.shopping===undefined?null:JSON.stringify(c.shopping));
    const items=shopping.items;
    if(data.characters.length===1 && c.name==="My first character" && c.level===1 && !c.hero && !c.build &&
      !c.goals.length && !c.plans.length && !sets.length && !plans.length && !watches.length &&
      !items.length && !shopping.lastReview && !Object.values(shopping.budgets).some(Boolean) && !c.baseline && !c.resistances)return null;
    return {name:c.name.trim(),level:c.level,done:c.goals.filter(g=>g.done).length,goals:c.goals.length,
      skills:c.plans.length,loadouts:sets.length,hasGear:!!(sets.length||c.baseline),pending:items.filter(i=>!i.bought).length,due:dueQuotes(shopping,now).size,
      hits:watchResults(watches,plans,sets).filter(row=>row.hit).length,plans:plans.length};
  }catch{return null;}
}
