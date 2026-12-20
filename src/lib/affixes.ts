import { stats, type Totals } from "./gear";

export const modifiers = [...stats,"All"] as const;
export type Bonuses = Record<typeof modifiers[number],string>;
export const emptyBonuses:Bonuses = {Str:"",Dex:"",Int:"",All:""};

// 空白表示装备没有该词缀。只接受平坦加成，避免将百分比误算成点数。
export function validBonus(text:string) {
  return text.trim()==="" || /^\+?\d{1,5}$/.test(text.trim());
}

export function itemSwap(current:Totals|null,oldItem:Bonuses,newItem:Bonuses):{
  after:Totals|null; error:string;
} {
  for (const item of [oldItem,newItem]) {
    const invalid = modifiers.find(k=>!validBonus(item[k]));
    if (invalid) return {after:null,error:(item===oldItem?"Old":"New")+" "+invalid+" must be a flat bonus from 0 to 99,999."};
  }
  if (!current) return {after:null,error:"Enter all three current totals, including your equipped item."};
  if (!modifiers.some(k=>oldItem[k].trim() || newItem[k].trim()))
    return {after:null,error:"Enter an old or new bonus to start. Blank bonuses count as zero."};
  const after = {...current};
  for (const k of stats) {
    const removed = Number(oldItem[k])+Number(oldItem.All);
    if (removed>current[k]) return {after:null,error:"Old bonuses exceed current "+k+". Check the All row and your current totals."};
    after[k]=current[k]-removed+Number(newItem[k])+Number(newItem.All);
    if (after[k]>99999) return {after:null,error:"After "+k+" exceeds 99,999. Check the new item."};
  }
  return {after,error:""};
}
