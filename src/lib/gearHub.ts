import {analyze} from "./rareAdvisor";
import {affix} from "./rareAffixes";
import {dayNow,ledgerKey,readSales,type Sale} from "./rareSales";

export const hubKey="poe2-gear-hub-v1";
export const resumeKey="poe2-gear-resume-v1";
export const statuses=["Review","Keep","Listed"] as const;
export type Stage=typeof statuses[number];
export type Tracked={id:string;text:string;league:string;stage:Stage;since:string;checked?:string};
const normalize=(s:string)=>s.trim().replace(/\r\n/g,"\n");
export function readHub(raw:string|null):Tracked[]{
  const list=JSON.parse(raw??"[]");
  if(!Array.isArray(list)||list.length>100||!list.every(r=>r&&typeof r.id==="string"&&/^[a-f0-9-]{36}$/.test(r.id)&&
    typeof r.text==="string"&&r.text.length<=12000&&!!analyze(r.text)&&
    typeof r.league==="string"&&r.league.trim()&&r.league.length<=64&&statuses.includes(r.stage)&&
    (r.checked===undefined||typeof r.checked==="string"&&/^\d{4}-\d\d-\d\d$/.test(r.checked))&&
    typeof r.since==="string"&&/^\d{4}-\d\d-\d\d$/.test(r.since)&&Number.isFinite(Date.parse(r.since)))||
    new Set(list.map(r=>r.id)).size!==list.length)throw Error("Invalid saved gear. Check browser storage.");
  return list;
}
export function findGear(list:Tracked[],text:string,league:string){
  return list.find(r=>normalize(r.text)===normalize(text)&&r.league.toLowerCase()===league.trim().toLowerCase());
}
export function changeGear(store:Storage,change:(list:Tracked[])=>Tracked[]){
  const next=change(readHub(store.getItem(hubKey)));
  const raw=JSON.stringify(next);
  readHub(raw);
  if(next.length)store.setItem(hubKey,raw);
  else store.removeItem(hubKey);
}
export function track(store:Storage,text:string,league:string){
  changeGear(store,list=>{
    if(!league.trim()||league.trim().length>64)throw Error("Enter a league first.");
    if(findGear(list,text,league))throw Error("Already saved for this league.");
    if(list.length>=100)throw Error("Remove a saved item to make space.");
    return [{id:crypto.randomUUID(),text:normalize(text),league:league.trim(),stage:"Review",since:dayNow()},...list];
  });
}
// 成交状态从账本推导，删除私人记录后还原原来的管理状态。
export function linkSale(store:Storage,text:string,league:string,expected?:string){
  const gear=findGear(readHub(store.getItem(hubKey)),text,league);
  if(expected&&gear?.id!==expected)throw Error("Saved gear changed. Open it again.");
  if(gear&&readSales(store.getItem(ledgerKey)).some(s=>s.gearId===gear.id))
    throw Error("Already sold. Check the ledger before recording another sale.");
  return gear?.id;
}
export function eligible(s:Sale,now=Date.now()){
  return !s.receipt&&!s.unlinked&&!s.shared&&s.day>=new Date(now-29*86400000).toISOString().slice(0,10)
    &&(Object.values(s.values).some(v=>v!==0)||s.mods.some(m=>!!affix(m)));
}
