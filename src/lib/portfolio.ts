import {categories,watchKey,type Quote} from "./market";
import {gearKey,gearReport,readGear,type Owned} from "./marketGear";
import {positive,stale} from "./marketBudget";
import {watchIds} from "./marketTrends";
import {units,type Sale} from "./rareSales";

export type Group={category:string;gear:Owned[];buys:{id:number;target:number}[]};
export function savedMarkets(store:Storage){
  const leagues=new Set<string>();
  let incomplete=false;
  for(let i=0;i<store.length;i++){
    const key=store.key(i);
    if(!key||!/^poe2-market-(gear-)?v1:\[.*\]$/.test(key))continue;
    try{
      const [league,category]=JSON.parse(key.slice(key.indexOf(":")+1));
      if(typeof league==="string"&&league.trim()&&league.length<=100&&Object.hasOwn(categories,category)
        &&(key===gearKey(league,category)||key===watchKey(league,category)))leagues.add(league);
    }catch{incomplete=true}
  }
  const markets=new Map<string,Group[]>();
  for(const league of leagues){
    const groups:Group[]=[];
    for(const category of Object.keys(categories)){
      let gear:Owned[]=[],buys:Group["buys"]=[];
      try{gear=readGear(store.getItem(gearKey(league,category)))}catch{incomplete=true}
      try{
        const k=watchKey(league,category),targets=JSON.parse(store.getItem(k+":targets")??"{}");
        buys=watchIds(store.getItem(k)).flatMap(id=>positive(targets[id])?[{id,target:Number(targets[id])}]:[]);
      }catch{incomplete=true}
      if(gear.length||buys.length)groups.push({category,gear,buys});
    }
    if(groups.length)markets.set(league,groups);
  }
  return {markets,incomplete};
}
export function portfolio(groups:Group[],quotes:Record<string,Quote[]|null>,now:number){
  const alerts:{name:string;side:"Buy"|"Sell";target:number;price:number;time:number;crossed:boolean}[]=[];
  const waiting:{name:string;side:"Buy"|"Sell";target:number;price?:number;time?:number}[]=[];
  let units=0,priced=0,compared=0,value=0,difference=0,change=0,paired=0,targets=0,missing=0;
  const holdings=groups.flatMap(({category,gear,buys})=>{
    const rows=quotes[category]??[];
    const report=gearReport(gear,rows,now);
    units+=report.units;priced+=report.priced;compared+=report.compared;
    value+=report.value??0;difference+=report.difference??0;
    function check(side:"Buy"|"Sell",target:number,name:string,row?:Quote){
      targets++;
      const p=row?.points.at(-1);
      if(!row||!p||!Number.isFinite(p.time)||stale(p.time,now)||!Number.isFinite(p.price)||p.price<=0){
        missing++;waiting.push({name,side,target});return
      }
      const prior=row.points.find(q=>q.time===p.time-86400000&&Number.isFinite(q.price)&&q.price>0);
      if(side==="Buy"?p.price<=target:p.price>=target)
        alerts.push({side,target,name:row.name,price:p.price,time:p.time,crossed:!!prior&&(side==="Buy"?prior.price>target:prior.price<target)});
      else waiting.push({side,target,name,price:p.price,time:p.time});
    }
    for(const b of buys){
      const row=rows.find(r=>r.id===b.id);
      check("Buy",b.target,row?.name??category+" #"+b.id,row);
    }
    for(const {item,daily} of report.items){
      if(daily!==null){change+=daily;paired+=item.qty}
      if(item.sell)check("Sell",Number(item.sell),item.name,rows.find(r=>r.id===item.id&&r.name===item.name));
    }
    return report.items.map(r=>({...r,category}));
  });
  return {alerts,waiting,targets,missing,holdings,units,priced,compared,paired,value:priced?value:null,
    difference:compared?difference:null,change:paired?change:null};
}

// 账本以千分之一通货为整数单位，未知成本不参与已实现收益。
export function proceeds(rows:Sale[],league:string,days:number,now:number){
  const cutoff=days?new Date(now-(days-1)*86400000).toISOString().slice(0,10):"";
  return units.flatMap(unit=>{
    const sales=rows.filter(r=>r.league===league&&r.unit===unit&&r.day>=cutoff);
    if(!sales.length)return [];
    let total=0,profit=0,known=0;
    for(const r of sales){
      const amount=Math.round(r.amount*1000);
      total+=amount;
      if(r.cost!==undefined){known++;profit+=amount-Math.round(r.cost*1000)}
    }
    return [{unit,count:sales.length,total:total/1000,known,profit:known?profit/1000:null}];
  });
}
