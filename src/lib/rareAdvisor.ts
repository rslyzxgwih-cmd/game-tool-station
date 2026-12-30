import {parseItemText} from "./itemText";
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
  const signals:string[]=[];
  if(values.Life>0 && positive.some(k=>["Fire","Cold","Lightning","Chaos"].includes(k))) signals.push("Life and resistance together can cover two defensive needs.");
  if(values.Speed>0) signals.push("Compare movement speed with other items in this slot.");
  if(values.DPS>0) signals.push("Compare weapon DPS within the same class. Check damage types for your skill.");
  if(positive.filter(k=>["Fire","Cold","Lightning","Chaos"].includes(k)).length>=2) signals.push("Multiple resistances can help free up another gear slot.");
  if(values.Str || values.Dex || values.Int) signals.push("Check attribute requirements before removing this piece.");
  return {name:names[0],base:names[1],slot,values,counted,other,signals,positive};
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
  const status=!item.counted.length || !current.counted.length?"Insufficient tracked stats":
    price===null?"Enter a price":!/^\d{1,7}(\.\d{1,2})?$/.test(budget)?"Enter a budget":
    price>Number(budget)?"Over budget":gain<=0?"No target gain":changes.some(c=>c.n<0)?"Review losses":"Eligible";
  return {item,comparison:{current,changes,gain,price,status}};
}
export function recommend(results:ReturnType<typeof review>[]){
  return results.filter(r=>r.comparison?.status==="Eligible").sort((a,b)=>
    b.comparison!.gain-a.comparison!.gain || a.comparison!.price!-b.comparison!.price!)[0];
}
