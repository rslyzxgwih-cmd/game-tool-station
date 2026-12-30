// 只识别完整、无条件的英文词缀。面板 DPS 已含本地攻速，不重复乘算。
export type Affix={name:string;value:number;percent:boolean;step:number;kind:"level"|"attack"|"cast"|"defence"|"critical"|"spirit"};
const rules:[RegExp,string,Affix["kind"],number][]=[
  [/^\+(\d+) to Level of all ((?:(?:Fire|Cold|Lightning|Chaos|Physical|Elemental|Minion|Melee|Projectile|Attack|Spell|Bow|Curse|Aura|Warcry|Spear|Crossbow) ){0,2}Skills)$/i,"","level",1],
  [/^\+(\d+) to Spirit$/i,"Spirit","spirit",10],
  [/^\+(\d+) to maximum Energy Shield$/i,"Maximum energy shield","defence",20],
  [/^(\d+)% increased Energy Shield$/i,"Increased energy shield","defence",20],
  [/^(\d+)% increased Attack Speed$/i,"Attack speed","attack",5],
  [/^(\d+)% increased Cast Speed$/i,"Cast speed","cast",5],
  [/^\+(\d+(?:\.\d+)?)% to Critical Hit Chance$/i,"Flat critical hit chance","critical",1],
  [/^(\d+)% increased Critical Hit Chance$/i,"Increased critical hit chance","critical",10],
  [/^(\d+)% increased Critical Hit Chance for Spells$/i,"Spell critical hit chance","critical",10],
  [/^\+(\d+)% to Critical Damage Bonus$/i,"Critical damage bonus","critical",10],
  [/^(\d+)% increased Critical Damage Bonus$/i,"Increased critical damage bonus","critical",10],
];
export function affix(line:string):Affix|undefined{
  const clean=line.trim().replace(/\s*\((implicit|explicit|crafted|enchant|rune|corrupted|desecrated|fractured)\)$/i,"")
    .replace(/^(\+?\d+(?:\.\d+)?)\(\d+(?:\.\d+)?[-–—]\d+(?:\.\d+)?\)/,"$1");
  for(const [pattern,label,kind,step] of rules){
    const m=pattern.exec(clean);
    if(m&&+m[1]>0&&+m[1]<100000){
      const name=label||m[2].toLowerCase().replace(/\b[a-z]/g,(s:string)=>s.toUpperCase())+" level";
      return {name,kind,step,value:+m[1],percent:clean.includes("%")};
    }
  }
}
export function affixes(lines:string[]){
  const map=new Map<string,Affix>();
  for(const line of lines){
    const a=affix(line);
    if(a)map.set(a.name,{...a,value:Number(((map.get(a.name)?.value??0)+a.value).toFixed(3))});
  }
  return [...map.values()].sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
}
export function affixText(a:Affix){
  return "+"+a.value+(a.percent?"% ":" ")+a.name;
}
export function differences(before:Affix[],after:Affix[]){
  const names=new Set([...before,...after].map(a=>a.name));
  return [...names].flatMap(name=>{
    const a=before.find(x=>x.name===name),b=after.find(x=>x.name===name);
    const delta=Number(((b?.value??0)-(a?.value??0)).toFixed(3));
    return delta?[{name,delta,text:(delta>0?"+":"")+delta+((b??a)?.percent?"% ":" ")+name}]:[];
  });
}
