import { applyChanges, type Changes } from "./changeInputs";
import { compareLoadouts, loadoutChecklist, type Loadout } from "./loadouts";
import type { Entry } from "./planner";
export { attributeKeys, resistanceKeys, capKeys, type Changes } from "./changeInputs";

export function previewChanges(base:Loadout,inputs:Changes,entries:Entry[],level:number) {
  const result=applyChanges(base,inputs);
  if (!result) return null;
  if (!result.totals) return {error:result.error};
  const proposed={name:base.name,...result};
  const {gear,resists}=compareLoadouts(base,proposed,entries,level);
  return {proposed,gear,resists,lines:loadoutChecklist(proposed,gear,level).lines};
}
