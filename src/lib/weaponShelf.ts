import { weaponDps, type Weapon } from "./weaponDps";

export const shelfKey="poe2-weapons-v1";
export const currencies=["Exalted Orb","Divine Orb","Chaos Orb"] as const;
export type Price={quotedAt?:number;amount:string;unit:typeof currencies[number]};
export const emptyPrice:Price={amount:"",unit:currencies[0]};
export type Favorite={name:string;weapon:Weapon};
export type Comparison={time:number;a:Weapon;b:Weapon;price:Price};
export type Shelf={favorites:Favorite[];history:Comparison[]};

// 保存对比和确认报价是两次不同的操作，旧记录不能从保存时间推断报价日期。
export function enteredPrice(unit:Price["unit"],amount:string,now=Date.now()):Price {
  return amount.trim()?{unit,amount,quotedAt:now}:{unit,amount};
}

export function weaponQuoteAge(price:Price,now:number){
  if(!price.amount.trim())return null;
  const at=price.quotedAt;
  if(!at || at>now || at<0 || !Number.isSafeInteger(at))return {days:null,review:true};
  const days=Math.floor((now-at)/86400000);
  return {days,review:days>=7};
}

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
    const amount=price.amount.trim(),at=price.quotedAt;
    const dated=amount && at!==undefined && Number.isSafeInteger(at) && at>0 && at<=time;
    return {time,a:readWeapon(a),b:readWeapon(b),price:{unit:price.unit,amount,...(dated?{quotedAt:at}:{})}};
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

// 候选武器的报价只用于当前基准，空报价与零成本分开处理。
export const metrics=["total","physical","elemental","chaos"] as const;
export type Metric=typeof metrics[number];
export function candidateKey(f:Favorite){
  return JSON.stringify([f.name,f.weapon.aps,f.weapon.physical,f.weapon.elemental,f.weapon.chaos]);
}

export function rankWeapons(base:Weapon,favorites:Favorite[],quotes:Map<string,string>,
  metric:Metric,byCost:boolean,budget:string,gainsOnly:boolean){
  const start=weaponDps(base)?.[metric];
  if(start===undefined) return null;
  const limit=priceNumber(budget);
  const rows=favorites.map(f=>{
    const key=candidateKey(f);
    const amount=quotes.get(key)??"";
    const score=weaponDps(f.weapon)![metric]!;
    // 伤害上限、下限为整数，攻速最多三位小数，最小 DPS 步长为 1/2000。
    const gain=(Math.round(score*2000)-Math.round(start*2000))/2000;
    let cost:number|null=null,invalid=false;
    try {cost=priceNumber(amount);} catch {invalid=true;}
    const rate=cost!==null && gain>0 ? cost/gain : null;
    return {f,key,amount,score,gain,cost,rate,invalid};
  });
  const ranked=rows.filter(r=>(!gainsOnly || r.gain>0) && (!byCost || r.rate!==null) &&
    (limit===null || (r.cost!==null && r.cost<=limit)));
  ranked.sort((a,b)=>(byCost ? a.rate!-b.rate! : 0) || b.score-a.score || a.f.name.localeCompare(b.f.name,"en"));
  return {start,rows,ranked};
}
