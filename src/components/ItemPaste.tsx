import { useState } from "react";
import { modifiers, type Bonuses } from "@/lib/affixes";
import { parseItemText } from "@/lib/itemText";

const button = "min-h-11 rounded-md border border-white/20 px-3 text-sm font-bold disabled:opacity-40";
type Side = "Old"|"New";

export function ItemPaste({apply}:{apply:(side:Side,value:Bonuses)=>void}) {
  const [side,setSide] = useState<Side|null>(null);
  const [raw,setRaw] = useState("");
  const preview = parseItemText(raw);
  function close() { setSide(null);setRaw(""); }
  return <div className="min-w-0 space-y-3">
    <div className="flex flex-wrap gap-2">
      {(["Old","New"] as const).map(target=><button key={target} className={button+" aria-expanded:bg-cyan-950"}
        disabled={!!side && !!raw} aria-expanded={side===target} onClick={()=>{setRaw("");setSide(target);}}>
        Paste {target.toLowerCase()} item</button>)}
    </div>
    {side && <div className="space-y-3 rounded-md bg-zinc-900 p-3 [overflow-wrap:anywhere]">
      <label className="block font-semibold">{side} item text
        <textarea autoFocus rows={5} spellCheck={false} autoComplete="off" value={raw}
          onChange={e=>setRaw(e.target.value)} placeholder={"+12 to Dexterity\n+5 to all Attributes"}
          className="mt-2 block w-full min-w-0 rounded border border-white/20 bg-black p-2 text-base font-normal"/>
      </label>
      <p className="text-xs leading-5 text-zinc-300">Paste one item or its modifier lines. English and Chinese flat attribute lines only. Text stays in this tab. Check skipped lines for conditions or percentages.</p>
      <div role="status">{preview.error ? <p className="text-amber-200">{preview.error}</p> :
        <p className="font-bold text-cyan-100">{modifiers.map(k=>k+" +"+(preview.bonuses[k]||0)).join(" · ")}</p>}</div>
      {!!preview.matched.length && <div>
        <p>Counted · {preview.matched.length}</p>
        <ul className="max-h-36 overflow-y-auto text-cyan-100">{preview.matched.map((line,i)=><li key={i}>{line}</li>)}</ul>
      </div>}
      {!!preview.skipped.length && <details>
        <summary className="cursor-pointer py-2 text-amber-200">Skipped lines · {preview.skipped.length}</summary>
        <ul className="max-h-40 overflow-y-auto text-zinc-300">{preview.skipped.map((line,i)=><li key={i}>{line}</li>)}</ul>
      </details>}
      <p>Applying replaces all four {side.toLowerCase()} item bonuses. Missing bonuses become zero.</p>
      <div className="flex flex-wrap gap-2">
        <button className={button+" bg-cyan-100 text-zinc-950"} disabled={!!preview.error} onClick={()=>{
          apply(side,preview.bonuses);
          window.gtag?.("event","gear_paste_apply",{tool:"support_gems"});
          close();
        }}>Apply {side.toLowerCase()} bonuses</button>
        <button className={button} onClick={close}>Cancel paste</button>
      </div>
    </div>}
  </div>;
}
