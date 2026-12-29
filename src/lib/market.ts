export const categories = {weapon:"Weapons", armour:"Armour", accessory:"Accessories", jewel:"Jewels", flask:"Flasks"};
export type Quote = {id:number; name:string; base:string; points:{time:number; price:number}[]};
export type Snapshot = { leagues:string[]; league:string; category:string; rows:Quote[] };

export function leaguesFrom(data:unknown):string[] {
  if (!Array.isArray(data)) return [];
  return data.filter(x => x && (x.IsCurrent === true || x.Value === "Standard") &&
    typeof x.Value === "string" && x.DefaultCurrency?.ApiId === "exalted")
    .map(x => x.Value).sort((a,b)=>Number(/^(HC |Standard$)/.test(a))-Number(/^(HC |Standard$)/.test(b)));
}

export function quotesFrom(items:unknown, now:number):Quote[] {
  if (!Array.isArray(items)) return [];
  return items.flatMap(x=>{
    if (!x || !Number.isSafeInteger(x.UniqueItemId) || typeof x.Name !== "string" || !x.Name.trim() || x.Name.trim().toUpperCase()==="INCOMPLETE") return [];
    const history = new Map<number,number>();
    if (Array.isArray(x.PriceLogs)) for(const point of x.PriceLogs) {
      const time = typeof point?.Time === "string" ? Date.parse(point.Time) : NaN;
      if(time > 0 && time <= now && Number.isFinite(point.Price) && point.Price > 0)
        history.set(time, point.Price);
    }
    const points = [...history].sort(([a],[b])=>a-b).map(([time,price])=>({time,price}));
    return [{id:x.UniqueItemId, name:x.Name, base:typeof x.Type==="string"?x.Type:"", points}];
  });
}

export function lookup(input:string) {
  const lines=input.split(/\r?\n/).map(s=>s.trim());
  const rarity=lines.findIndex(s=>/^Rarity:\s*Unique$/i.test(s));
  return (rarity<0 ? input.trim() : lines[rarity+1] || "").toLowerCase();
}
export function watchKey(league:string, category:string){
  return "poe2-market-v1:"+JSON.stringify([league,category,"exalted"]);
}
export function compareOffer(raw:string, quote?:number){
  const amount=Number(raw);
  if(!quote || !Number.isFinite(amount) || amount<=0) return null;
  const diff=(amount/quote-1)*100;
  return Number.isFinite(diff)?diff:null;
}
