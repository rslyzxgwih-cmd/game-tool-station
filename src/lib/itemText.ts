import { emptyRes, resistanceLine, resistanceKeys } from "./resistanceText";
import { emptyBonuses, modifiers, type Bonuses } from "./affixes";

const names = new Map<string,keyof Bonuses>([
  ["strength","Str"],["dexterity","Dex"],["intelligence","Int"],["all attributes","All"],
  ["力量","Str"],["敏捷","Dex"],["智慧","Int"],["智力","Int"],
  ["全属性","All"],["所有属性","All"],["全部属性","All"],["全能力值","All"],
  ["全屬性","All"],["所有屬性","All"],["全部屬性","All"],
]);

// 只处理完整的固定加成行，不能从条件、需求或百分比中截取数字。
function parseLine(line:string) {
  const clean = line.toLowerCase().replace(/\s*\((?:implicit|explicit|crafted|enchant|rune|corrupted)\)$/,"");
  const prefix = /^\+\s*(\d{1,5})(?:\(\d{1,5}[-–]\d{1,5}\))?\s*(?:to\s+)?(.+)$/.exec(clean);
  const suffix = /^(力量|敏捷|智慧|智力|(?:全|所有|全部)[属屬]性|全能力值)\s*\+\s*(\d{1,5})$/.exec(clean);
  const m = prefix ?? (suffix && [suffix[0],suffix[2],suffix[1]]);
  if (!m) return null;
  const keys = m[2].split(/\s+and\s+|\s*[和与與、及]\s*/).map(part=>names.get(part.trim()));
  if (keys.length>2 || new Set(keys).size!==keys.length || (keys.length>1 && keys.includes("All"))) return null;
  if (!keys.every((k):k is keyof Bonuses=>k!==undefined)) return null;
  return {keys,amount:Number(m[1])};
}

export function parseItemText(raw:string) {
  const res = {...emptyRes};
  const bonuses = {...emptyBonuses};
  const matched:string[] = [], skipped:string[] = [];
  const result = (error:string)=>({bonuses,res,matched,skipped,error});
  if (raw.length>16000) return result("Text too long. Paste one item or just its modifier lines.");
  const lines = raw.normalize("NFKC").split(/\r\n?|\n/).map(s=>s.trim().replace(/\s+/g," ")).filter(Boolean);
  if (!lines.length) return result("Paste one item to preview its bonuses.");
  for (const header of [/^(?:item class|物品类别|物品種類|物品种类|物品類別)\s*:/i,/^(?:rarity|稀有度)\s*:/i]) {
    if (lines.filter(s=>header.test(s)).length>1) return result("Multiple items detected. Paste one item at a time.");
  }
  for (const line of lines) {
    if (/^-{3,}$/.test(line)) continue;
    const hit = parseLine(line);
    if (!hit) {
      const resistance=resistanceLine(line);
      if(!resistance) {skipped.push(line);continue;}
      matched.push(line);
      for(const k of resistance.keys) res[k]=String(Number(res[k])+resistance.amount);
      continue;
    }
    matched.push(line);
    for (const k of hit.keys) bonuses[k]=String(Number(bonuses[k])+hit.amount);
  }
  if (resistanceKeys.some(k=>Math.abs(Number(res[k]))>9999)) return result("Combined resistance exceeds the input range.");
  if (modifiers.some(k=>Number(bonuses[k])>99999)) return result("Combined bonus exceeds 99,999. Check the pasted lines.");
  return result(matched.length ? "" : "No supported attributes or resistances found. Check the text or enter bonuses manually.");
}
