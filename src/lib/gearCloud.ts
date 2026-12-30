import {readHub,type Tracked} from "./gearHub";

// 重建允许同步的字段，不能把账本、回执或额外属性序列化到云端。
export function cloudItems(input:unknown){
  const data=readHub(JSON.stringify(input));
  if(data.some(r=>r.text.length>8000||r.text.split(/\r?\n/).filter(l=>/^Item Class:/i.test(l)).length!==1))throw Error("Use a single item per tooltip, up to 8,000 characters.");
  const clean=data.map(({id,text,league,stage,since,checked})=>({id,text,league,stage,since,checked}));
  if(new TextEncoder().encode(JSON.stringify(clean)).length>256000)throw Error("Cloud slot exceeds 256 KB.");
  return clean;
}
export function mergeCloud(local:Tracked[],cloud:Tracked[],sold:Set<string>){
  const next=[...local];
  for(const g of cloud){
    if(sold.has(g.id)||next.some(r=>r.id===g.id||r.league.toLowerCase()===g.league.toLowerCase()&&r.text===g.text))continue;
    next.push(g);
  }
  if(next.length>100)throw Error("Import would exceed 100 saved items. Nothing changed.");
  return next;
}
