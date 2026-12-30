import {keys,type Key} from "./rareAdvisor";
import {duplicate,price,saleHint,validDay,type Sale,type Unit} from "./rareSales";

function fields(line:string){
  const sep=line.includes("\t")?"\t":",";
  const a:string[]=[];
  let field="",quoted=false;
  for(let i=0;i<line.length;i++){
    const c=line[i];
    if(c==='"'){
      if(quoted&&line[i+1]==='"'){field+='"';i++}
      else quoted=!quoted;
    }else if(c===sep&&!quoted){a.push(field.trim());field=""}
    else field+=c;
  }
  return quoted?[]:[...a,field.trim()];
}
function currency(s:string):Unit|undefined{
  const value=s.toLowerCase().replace(/ orbs?$/,"");
  if(["ex","exalted"].includes(value))return "Exalted";
  if(["div","divine"].includes(value))return "Divine";
  if(value==="chaos")return "Chaos";
}
export type ImportRow={line:number;raw:string;error?:string;sale?:Sale};
export function previewSales(text:string,league:string,day:string,existing:Sale[],skip:number[]=[]):ImportRow[]{
  const lines=text.replace(/^\uFEFF/,"").split(/\r\n?|\n/);
  if(text.length>64000||lines.filter(s=>s.trim()).length>101)throw Error("Split this file into batches of 100 sales or fewer.");
  const result:ImportRow[]=[],seen=[...existing];
  for(const [i,s] of lines.entries()){
    const raw=s.trim(),line=i+1;
    if(!raw)continue;
    const parts=fields(raw);
    if(!result.length&&/^(date,league,)?(name|item),amount,(currency|unit)$/i.test(parts.join(",")))continue;
    if(result.length>=100)throw Error("Use at most 100 sales per batch.");
    const row:ImportRow={line,raw};
    result.push(row);
    if(skip.includes(line))continue;
    let d=day,l=league.trim(),name="",value="",u="";
    if(parts.length===5)[d,l,name,value,u]=parts;
    else if(parts.length===3)[name,value,u]=parts;
    else if(parts.length===1){
      const hint=saleHint(raw)[0];
      if(hint)({name,amount:value,unit:u}=hint);
    }
    const amount=price(value),unit=currency(u);
    if(!name||name.length>100||!amount||!unit){row.error="Check item, amount and written currency.";continue}
    if(!validDay(d)||!l||l.length>64){row.error="Set the league and a valid UTC sale date.";continue}
    const sale:Sale={id:"",day:d,league:l,name,amount,unit,unlinked:true,base:"No tooltip",slot:"Unknown",
      values:Object.fromEntries(keys.map(k=>[k,0])) as Record<Key,number>,mods:[]};
    if(duplicate(seen,sale)){row.error="Possible duplicate";continue}
    row.sale=sale;seen.push(sale);
  }
  return result;
}
