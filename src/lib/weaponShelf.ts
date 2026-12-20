import { weaponDps, type Weapon } from "./weaponDps";

export const shelfKey="poe2-weapons-v1";
export const currencies=["Exalted Orb","Divine Orb","Chaos Orb"] as const;
export type Price={amount:string;unit:typeof currencies[number]};
export const emptyPrice:Price={amount:"",unit:currencies[0]};
export type Favorite={name:string;weapon:Weapon};
export type Comparison={time:number;a:Weapon;b:Weapon;price:Price};
export type Shelf={favorites:Favorite[];history:Comparison[]};

export function priceNumber(amount:string) {
  const raw=amount.trim();
  if (!raw) return null;
  if (!/^\d{1,9}(\.\d{1,4})?$/.test(raw)) throw new Error("Enter a non-negative price with up to 9 whole digits and 4 decimals. Use a dot for decimals.");
  return Number(raw);
}

export function upgradeCost(a:number,b:number,amount:string) {
  const cost=priceNumber(amount);
  if(cost===null) return null;
  if(b<=a) return {gain:false as const};
  return {gain:true as const,value:cost/(b-a)};
}

function readWeapon(w:Weapon):Weapon {
  const {physical,elemental,chaos,aps}=w;
  const clean={physical,elemental,chaos,aps};
  if(Object.values(clean).some(v=>typeof v!=="string" || v.length>128) || !weaponDps(clean)?.total)
    throw new Error("Invalid saved weapon");
  return clean;
}

export function nameId(s:string){return s.normalize("NFKC").trim().toLowerCase();}

export function readShelf(raw:string|null):Shelf {
  if(raw===null) return {favorites:[],history:[]};
  const data=JSON.parse(raw);
  if(!Array.isArray(data?.favorites) || !Array.isArray(data.history) ||
    data.favorites.length>30 || data.history.length>10) throw new Error("Invalid library");
  const names=new Set<string>(),times=new Set<number>();
  const favorites=data.favorites.map(({name,weapon}:Favorite)=>{
    if(typeof name!=="string" || !nameId(name) || name.length>40 || names.has(nameId(name))) throw new Error("Invalid name");
    names.add(nameId(name));
    return {name:name.trim(),weapon:readWeapon(weapon)};
  });
  const history=data.history.map(({time,a,b,price}:Comparison)=>{
    if(!Number.isSafeInteger(time) || time<=0 || time>8640000000000000 || times.has(time) ||
      !currencies.includes(price.unit) || typeof price.amount!=="string" || price.amount.length>24)
      throw new Error("Invalid comparison");
    priceNumber(price.amount);
    times.add(time);
    return {time,a:readWeapon(a),b:readWeapon(b),price:{unit:price.unit,amount:price.amount.trim()}};
  });
  return {favorites,history};
}

// 合并其他标签页的最新数据，删除收藏不影响独立的历史快照。
export function updateShelf(storage:Storage,change:(s:Shelf)=>Shelf) {
  const next=readShelf(JSON.stringify(change(readShelf(storage.getItem(shelfKey)))));
  if(next.favorites.length || next.history.length)storage.setItem(shelfKey,JSON.stringify(next));
  else storage.removeItem(shelfKey);
  return next;
}
