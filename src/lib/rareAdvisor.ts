import {parseItemText} from "./itemText";
import {affix,affixes,differences} from "./rareAffixes";
import {parseWeapon,weaponDps} from "./weaponDps";

export const keys=["Life","Fire","Cold","Lightning","Chaos","Speed","Str","Dex","Int","DPS"] as const;
export type Key=typeof keys[number];
export const labels:Record<Key,string>={Life:"Max life",Fire:"Fire res",Cold:"Cold res",Lightning:"Lightning res",Chaos:"Chaos res",Speed:"Move speed",Str:"Strength",Dex:"Dexterity",Int:"Intelligence",DPS:"Weapon DPS"};
export function format(k:Key,n:number){
  return (n>0?"+":"")+Number(n.toFixed(3))+(["Fire","Cold","Lightning","Chaos","Speed"].includes(k)?"%":"");
}
export function analyze(raw:string){
  const parsed=parseItemText(raw);
  if(parsed.error && !parsed.error.startsWith("No supported")) throw Error(parsed.error);
  const lines=raw.normalize("NFKC").split(/\r\n?|\n/).map(l=>l.trim().replace(/\s+/g," ")).filter(Boolean);
  const header=lines.findIndex(l=>/^Rarity:\s*Rare$/i.test(l));
  const slot=lines.find(l=>/^Item Class:/i.test(l))?.split(":")[1]?.trim();
  if(header<0 || !slot) throw Error("Copy a full English rare item including Item Class and Rarity: Rare.");
  if(lines.some(l=>/^Unidentified$/i.test(l))) throw Error("Identify the item first.");
  const names=lines.slice(header+1).slice(0,2);
  if(names.length!==2 || names.some(l=>/^---|:/.test(l))) throw Error("Include the rare name and base type.");
  const {res,bonuses}=parsed;
  const values:Record<Key,number>={
    Life:0,Fire:+res.Fire + +res.Elemental,Cold:+res.Cold + +res.Elemental,
    Lightning:+res.Lightning + +res.Elemental,Chaos:+res.Chaos,Speed:0,
    Str:+bonuses.Str + +bonuses.All,Dex:+bonuses.Dex + +bonuses.All,Int:+bonuses.Int + +bonuses.All,DPS:0
  };
  const counted=[...parsed.matched],other:string[]=[];
  for(const line of parsed.skipped){
    if(affix(line)){counted.push(line);continue}
    const m=/^([+-]?\d{1,5})(?:\(\d{1,5}[-–]\d{1,5}\))?( to maximum Life|% increased Movement Speed)(?: \((?:implicit|explicit|crafted|enchant|rune|corrupted)\))?$/i.exec(line);
    if(m){
      values[m[2].startsWith("%")?"Speed":"Life"]+=Number(m[1]);
      counted.push(line);
    }else if(!names.includes(line) && !/^(?:Item Class|Rarity|Item Level|Requirements|Level|Str|Dex|Int|Sockets|Quality|Attacks per Second|(?:Physical|Elemental|Chaos|Fire|Cold|Lightning) Damage):/i.test(line)) other.push(line);
  }
  if(lines.some(l=>/^Attacks per Second:/i.test(l))){
    values.DPS=weaponDps(parseWeapon(raw))!.total!;
    counted.push("Displayed damage × attack speed (average weapon DPS)");
  }
  const positive=keys.filter(k=>values[k]>0);
  const special=affixes(counted);
  const itemLevel=lines.find(l=>/^Item Level: \d+$/i.test(l))?.split(": ")[1];
  const signals:string[]=[];
  if(special.some(a=>a.kind==="level"))signals.push("Match the exact skill family and level bonus when checking listings.");
  if(special.some(a=>a.kind==="spirit"))signals.push("Check the Spirit needed for your active reservations before swapping.");
  if(special.some(a=>a.kind==="defence"))signals.push("Compare total energy shield on the item. Flat and percentage modifiers are separate.");
  if(values.DPS&&special.some(a=>a.kind==="attack"))signals.push("Displayed weapon DPS already uses attack speed. Do not multiply it again.");
  if(values.Life>0 && positive.some(k=>["Fire","Cold","Lightning","Chaos"].includes(k))) signals.push("Life and resistance together can cover two defensive needs.");
  if(values.Speed>0) signals.push("Compare movement speed with other items in this slot.");
  if(values.DPS>0) signals.push("Compare weapon DPS within the same class. Check damage types for your skill.");
  if(positive.filter(k=>["Fire","Cold","Lightning","Chaos"].includes(k)).length>=2) signals.push("Multiple resistances can help free up another gear slot.");
  if(values.Str || values.Dex || values.Int) signals.push("Check attribute requirements before removing this piece.");
  return {name:names[0],base:names[1],slot,values,counted,other,signals,positive,special,itemLevel};
}
export type Input={candidate:string,current:string,cost:string};
export function review(row:Input,focus:Key,budget:string){
  const item=analyze(row.candidate);
  if(!row.current.trim()) return {item};
  const current=analyze(row.current);
  if(current.slot.toLowerCase()!==item.slot.toLowerCase()) throw Error("Compare two items from the same item class.");
  if(!!current.values.DPS!==!!item.values.DPS) throw Error("Check the weapon damage and attack speed lines on both items.");
  const delta=(k:Key)=>Number((item.values[k]-current.values[k]).toFixed(3));
  const changes=keys.filter(k=>delta(k)!==0).map(k=>({k,n:delta(k)}));
  const price=/^\d{1,7}(\.\d{1,2})?$/.test(row.cost)?Number(row.cost):null;
  const gain=delta(focus);
  const specialChanges=differences(current.special,item.special);
  const status=!item.counted.length || !current.counted.length?"Insufficient tracked stats":
    price===null?"Enter a price":!/^\d{1,7}(\.\d{1,2})?$/.test(budget)?"Enter a budget":
    price>Number(budget)?"Over budget":gain<=0?"No target gain":changes.some(c=>c.n<0)||specialChanges.some(c=>c.delta<0)?"Review losses":"Eligible";
  return {item,comparison:{current,changes,specialChanges,gain,price,status}};
}
export function recommend(results:ReturnType<typeof review>[]){
  return results.filter(r=>r.comparison?.status==="Eligible").sort((a,b)=>
    b.comparison!.gain-a.comparison!.gain || a.comparison!.price!-b.comparison!.price!)[0];
}

// 保留判断只看物品本身和同部位差异，购买预算由升级排序单独处理。
export function keepVerdict({item,comparison}:ReturnType<typeof review>,focus:Key,minimum:string){
  const v=item.values;
  const manual=(reason:string)=>({title:"Review manually",reason});
  const check=(reason:string)=>({title:"Price-check before deciding",reason});
  const keep=(reason:string)=>({title:"Keep for your build",reason});
  const low=(reason:string)=>({title:"Lower priority for your build",reason});
  if(!item.counted.length || comparison?.status==="Insufficient tracked stats")
    return manual("Too few recognized stats. Check the full tooltip before deciding.");
  if(minimum && (!/^\d{1,7}(\.\d{1,3})?$/.test(minimum)||Number(minimum)<=0))
    return manual("Enter a positive minimum or clear the field.");
  const losses=comparison?.changes.filter(c=>c.n<0)??[];
  const specialLosses=comparison?.specialChanges.filter(c=>c.delta<0)??[];
  if(specialLosses.length)return manual("Check lost modifiers before swapping: "+specialLosses.map(c=>c.text).join(", ")+".");
  if(losses.length) return manual("Replacing your item costs "+losses.map(c=>format(c.k,c.n)+" "+labels[c.k]).join(", ")+". Check your character before swapping.");
  if(keys.some(k=>v[k]<0)) return manual("This item has a negative stat. Check whether your build can absorb it.");
  const target=labels[focus]+" "+format(focus,v[focus]);
  const meets=!minimum||v[focus]>=Number(minimum);
  const gap=meets?"":target+" falls short of your minimum by "+format(focus,Number(minimum)-v[focus]).replace(/^\+/,"")+". ";
  if(meets && comparison && comparison.gain>0)
    return keep(format(focus,comparison.gain)+" "+labels[focus]+" over your equipped item without losing tracked stats.");
  if(meets && minimum && !comparison) return keep(target+" meets your minimum. Compare your equipped item before swapping.");
  const res=[v.Fire,v.Cold,v.Lightning,v.Chaos].filter(n=>n>0);
  if(item.special.length)return check(gap+"Compare the highlighted rolls on the same base. A useful modifier alone does not establish a sale price.");
  if(v.Life>0 && res.length) return check(gap+"Life and resistance on one item can free up another slot.");
  if(v.Speed>0||v.DPS>0||res.length>=2)
    return check(gap+"Compare similar rolls on the same base in your league.");
  if(item.other.length||comparison?.current.other.length) return manual(gap+"Unscored lines may change the decision. Inspect them below.");
  if(!meets||comparison) return low(gap||"No gain in "+labels[focus]+". It may still suit another build.");
  return manual("Set a minimum or add your equipped rare to judge this drop against your build.");
}
