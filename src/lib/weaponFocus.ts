export type DamageFocus = "physical" | "elemental" | "chaos";
type Damage = Record<DamageFocus,number> & {total:number};
type Input = Damage | {error:string} | null;

export function compareFocus({a,b}:{a:Input;b:Input},focus:DamageFocus) {
  if (!a || !b || !("total" in a) || !("total" in b) || !(a.total>0 && b.total>0)) return null;
  const max=Math.max(a[focus],b[focus]);
  const bar=(weapon:Damage)=>({
    value:weapon[focus],
    share:100*weapon[focus]/weapon.total,
    width:max ? 100*weapon[focus]/max : 0,
  });
  const delta=b[focus]-a[focus];
  return {A:bar(a),B:bar(b),delta,reversal:delta*(b.total-a.total)<0};
}
