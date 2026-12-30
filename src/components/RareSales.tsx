"use client";
import {useEffect,useState} from "react";
import {previewSales,type ImportRow} from "@/lib/saleImport";
import {matchGroups} from "@/lib/rareSales";
import {evidence} from "@/lib/gearLab";
import {eligible,linkSale,track,type Tracked} from "@/lib/gearHub";
const tierLabels={
  exact:"Exact group · same base and tracked roll bands. Other modifiers may differ.",
  similar:"Similar rolls · same base, wider bands and minor stats may differ.",
  family:"Broad comparison · same item class, different bases possible. Check listings before pricing.",
  legacy:"Older reports · basic rolls only. Special modifiers were not recorded."
};
import {asks,daily,dayNow,duplicate,filters,groupDigest,ledgerKey,price,readSales,rolls,saleHint,units,validDay,type Rare,type Unit,type Sale,type summary} from "@/lib/rareSales";

const box="rounded-xl border border-zinc-700 bg-zinc-900/70 p-4 sm:p-5 space-y-3 min-w-0";
const input="block mt-1 w-full min-w-0 rounded-lg border border-zinc-600 bg-black/50 p-2 text-base text-white";
const btn="inline-block rounded-lg border border-zinc-600 px-3 py-2 font-semibold hover:border-amber-200 disabled:opacity-50";
type Stats=ReturnType<typeof summary>;
function StatsLine({stats,unit}:{stats:Stats;unit:Unit}){
  return stats&&<p className="font-semibold text-cyan-200">{stats.count} samples · Median {stats.median.toFixed(4).replace(/\.?0+$/,"")} {unit} · Range {stats.low}–{stats.high}</p>
}
async function community(data:Record<string,unknown>){
  const r=await fetch("/api/rare-sales",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),signal:AbortSignal.timeout(12000)});
  const result=await r.json();
  if(!r.ok)throw Object.assign(Error(result.error||"Community request failed."),{rejected:r.status===400||r.status===409||r.status===403||result.error?.includes("database offline")});
  return result;
}
const msg=(e:unknown)=>e instanceof Error?e.message:"Check your inputs.";
async function scan(file:File){
  if(file.size>6000000||!["image/png","image/jpeg","image/webp"].includes(file.type))throw Error("Use a cropped PNG, JPEG or WebP under 6 MB.");
  const bmp=await createImageBitmap(file);
  const size=bmp.width*bmp.height;
  bmp.close();
  if(size>8000000)throw Error("Crop to the sale rows first.");
  const {createWorker}=await import("tesseract.js");
  const root=location.origin+"/rare-ocr/";
  const w=await createWorker("eng",1,{workerPath:root+"worker.min.js",corePath:root+"core.wasm.js",langPath:root.slice(0,-1),workerBlobURL:false,cacheMethod:"none"});
  try{
    const text=(await w.recognize(file)).data.text;
    window.rareEvent?.(saleHint(text).length?"rare_ocr_success":"rare_ocr_failed");
    return text;
  }finally{await w.terminate()}
}

const prefs="poe2-rare-defaults-v1";
function Entry({item,save,text,tracked}:{item:Rare;save:(s:Sale)=>void;text:string;tracked?:Tracked}){
  const [league,L]=useState(tracked?.league??""),[unit,U]=useState<Unit>("Exalted"),[list,A]=useState("");
  const [notice,notify]=useState("");
  const [amount,P]=useState(""),[date,D]=useState(dayNow),[ocr,O]=useState(""),[busy,B]=useState(false);
  const [note,N]=useState(""),[market,M]=useState(""),[stats,S]=useState<Stats>(null);
  const [tier,setTier]=useState("");
  const quality=evidence(stats,tier);
  const [copy,C]=useState("");
  const [defaults,F]=useState("");
  useEffect(()=>{
    try{
      const data=JSON.parse(localStorage.getItem(prefs)??"null");
      if(data&&typeof data.league==="string"&&data.league.length<=64&&units.includes(data.unit)){
        L(tracked?.league??data.league);U(data.unit);F("Check league and currency before recording.");
      }
    }catch{F("Could not load saved settings.")}
  },[tracked?.league]);
  const filtersText=[item.slot,item.base,"Rare",...filters(item)].join("\n");
  const ready=!!league.trim();
  const hints=saleHint(ocr);
  let listings:Stats=null,error="";
  try{listings=asks(list,unit)}catch(e){error=msg(e)}
  function reset(){A("");S(null);P("");M("");N("")}
  async function lookup(expand:boolean){
    B(true);M("");S(null);
    try{
      const target={...item,league,unit,mods:[...item.counted,...item.other]};
      const groups=await matchGroups(target);
      const legacy=expand&&!item.special.length&&!item.other.some(l=>/^corrupted$/i.test(l))?await groupDigest(target):undefined;
      const response=await community({action:"lookup",...(expand?groups:{bucket:groups.bucket}),legacy});
      S(response.stats);setTier(response.tier??"");
      window.rareEvent?.(response.stats?"rare_lookup_match":"rare_lookup_empty");
      M(response.stats?tierLabels[response.tier as keyof typeof tierLabels]:"Not enough recent reports. No sale estimate.");
    }catch(e){M(msg(e))}finally{B(false)}
  }
  function record(){
    try{
      const value=price(amount);
      if(!ready||!value||!validDay(date))throw Error("Enter a league, a positive sale price and a valid UTC date.");
      if(!confirm("Confirm your own completed sale of "+item.name+" for "+amount+" "+unit+" in "+league+" on "+date+" UTC? Do not record samples or asking prices."))return;
      save({id:crypto.randomUUID(),name:item.name,base:item.base,slot:item.slot,league:league.trim(),amount:value,unit,day:date,values:item.values,mods:[...item.counted,...item.other]});
      window.rareEvent?.("rare_sale_saved");
      P("");O("");N("Saved on this device. Nothing shared.");
    }catch(e){N(msg(e))}
  }
  return <>
    <div className={box}>
      <h3 className="text-xl font-bold text-amber-200 break-words">{item.name} · {item.base}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>League name<input disabled={busy||!!tracked} className={input} maxLength={64} value={league} onChange={e=>{L(e.target.value);notify("");reset()}} placeholder="Exact league, e.g. Standard"/></label>
        <label>Currency<select disabled={busy} className={input} value={unit} onChange={e=>{U(e.target.value as Unit);reset()}}>{units.map(u=><option key={u}>{u}</option>)}</select></label>
      </div>
      <p>Changing league or currency clears prices. Keep realms separate by including the realm in the league name.</p>
      <div className="space-y-2 rounded-lg border border-cyan-200/30 bg-black/25 p-3">
        <button id="estimate" className={btn+" scroll-mt-24 text-cyan-200"} disabled={!ready||busy} onClick={()=>lookup(true)}>{busy?"Working…":"Estimate from reported sales"}</button>
        <p>Uses anonymous group fingerprints to check unverified community sales from the last 30 UTC days. No listing prices are mixed in.</p>
        <p role="status">{market}</p><StatsLine stats={stats} unit={unit}/>
        {quality&&stats&&<div className="space-y-1">
          <p>Evidence · {quality.strength} · Range width {quality.spread}% of median</p>
          <p>Stronger requires the exact group, at least 15 samples and width ≤ 50%. Moderate requires an exact or similar group, at least 8 and width ≤ 100%. Otherwise limited. This is a heuristic, not a probability.</p>
          {listings&&<p>Asking median vs reported median · {Number((listings.median-stats.median).toFixed(4))} {unit} difference</p>}
        </div>}
      </div>
      {!tracked&&<div className="rounded-lg border border-amber-300/30 p-3">
        <button className={btn+" text-amber-200"} disabled={!ready||busy} onClick={()=>{
          try{track(localStorage,text,league);notify("Saved for review.");window.rareEvent?.("rare_gear_saved")}
          catch(e){notify(msg(e))}
        }}>Save to My gear</button>
        <a className="ml-3 inline-block text-cyan-200 underline" href="/tools/my-gear">Open My gear →</a>
        <p role="status">{notice||"Enter a league to keep this tooltip on this device, even with history off."}</p>
      </div>}
      <div className="flex flex-wrap gap-2">
        <button className={btn} disabled={!ready||busy} onClick={()=>{
          try{localStorage.setItem(prefs,JSON.stringify({league:league.trim(),unit}));F("Saved on this device for future items.")}
          catch{F("Could not save preferences.")}
        }}>Remember league &amp; currency</button>
        <button className={btn} disabled={busy} onClick={()=>{
          try{localStorage.removeItem(prefs);F("Saved preferences removed. Current inputs unchanged.")}
          catch{F("Could not remove preferences.")}
        }}>Forget defaults</button>
      </div>
      {defaults&&<p role="status">{defaults}</p>}
    </div>
    <div className="grid gap-4 md:grid-cols-2">
      <section className={box}>
        <h3 className="text-lg font-bold text-white">1 · Compare asking prices</h3>
        <p>Match this base and rarity. Start with two key stats at 90% of these rolls. Check sockets and untracked mods yourself.</p>
        <pre className="whitespace-pre-wrap break-words rounded-lg bg-black/40 p-3 text-cyan-100">{filtersText}</pre>
        <div className="flex flex-wrap gap-2"><button className={btn} onClick={async()=>{
          try{await navigator.clipboard.writeText(filtersText);C("Copied. Apply the filters manually on official trade.")}
          catch{C("Select and copy the filters above.")}
        }}>Copy filters</button>
        <a className={btn} href="https://www.pathofexile.com/trade2" target="_blank" rel="noopener noreferrer" onClick={()=>window.rareEvent?.("rare_trade_open")}>Open official trade ↗</a></div>
        <p role="status">{copy}</p>
        <label className="block">Comparable asks · {unit}<textarea disabled={!ready} className={input} rows={4} value={list} placeholder={ready?"One price per line from separate listings":"Enter a league above first"} onChange={e=>A(e.target.value)} maxLength={5000}/></label>
        <p>Entered listings only. No automatic market feed or confirmed sales.</p>
        {error&&<p className="text-rose-200">{error}</p>}
        <StatsLine stats={listings} unit={unit}/>
        {listings&&listings.count<5&&<p>Small sample. Check more listings before pricing.</p>}
      </section>
      <section className={box}>
        <h3 className="text-lg font-bold text-white">2 · Record a completed sale</h3>
        <p>Optional local OCR. Crop to English rows with item name, amount and written currency. Icons alone cannot identify currency. Check every field against the game.</p>
        <label className="block">Read screenshot<input className="mt-2 block w-full" type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={async e=>{
          const file=e.target.files?.[0];e.target.value="";if(!file)return;
          B(true);N("Reading on this device…");O("");P("");
          try{O(await scan(file));N("Check the text and select a matching row, or enter the price manually.")}
          catch(e){N("Could not read image. "+msg(e))}finally{B(false)}
        }}/></label>
        {ocr&&<label className="block">Recognized text<textarea className={input} value={ocr} onChange={e=>O(e.target.value)}/></label>}
        {hints.map((h,i)=><button key={i} className={btn+" break-words text-left"} disabled={busy||h.name.toLowerCase()!==item.name.toLowerCase()} onClick={()=>{if(unit!==h.unit){reset();U(h.unit)}P(h.amount);N("Check the price and date before saving.")}}>Use {h.name} · {h.amount} {h.unit}</button>)}
        <label className="block">Sold for · {unit}<input disabled={busy} className={input} value={amount} inputMode="decimal" onChange={e=>P(e.target.value)}/></label>
        <label className="block">Sale date (UTC)<input disabled={busy} className={input} type="date" max={dayNow()} value={date} onChange={e=>D(e.target.value)}/></label>
        <button className={btn} disabled={busy||!ready||!amount} onClick={record}>Save private sale</button>
        <p role="status" className="break-words text-amber-200">{note}</p>
      </section>
    </div>
    <section className={box}>
      <h3 className="text-lg font-bold text-white">3 · Community sales</h3>
      <p>Unverified reports from the last 30 UTC days. We try the same base and roll bands first, then wider bands on that base, then the same item class. League, currency and tracked skill bonuses stay fixed. Each result needs five network groups after filtering.</p>
      <div className="flex flex-wrap gap-2">
        <button className={btn} disabled={!ready||busy} onClick={()=>lookup(true)}>Check reported sales</button>
        <button className={btn} disabled={!ready||busy} onClick={()=>lookup(false)}>Exact group only</button>
      </div>
      <p>Only group fingerprints are sent for lookup. Older basic reports are a last resort for items without special rolls. Refresh after sharing or withdrawing.</p>
      <a className="inline-block text-cyan-200 underline" href="#estimate">View result by the league selector ↑</a>
    </section>
  </>
}
export function RareSales({items,texts,hub=false,tracked:active,resume}:{items:(Rare|undefined)[];texts:string[];hub?:boolean;tracked?:Tracked;resume?:Tracked}){
  const [pending,filter]=useState(false);
  const [rows,R]=useState<Sale[]>([]),[selected,I]=useState(0),[error,E]=useState(""),[busy,B]=useState(false);
  const index=items[selected]?selected:items.findIndex(Boolean);
  const item=items[index];
  const tracked=active??(resume&&resume.text===texts[index]?resume:undefined);
  useEffect(()=>{
    const load=()=>{try{R(readSales(localStorage.getItem(ledgerKey)))}catch(e){R([]);E(msg(e))}};
    load();window.addEventListener("storage",load);window.addEventListener("pageshow",load);
    return ()=>{window.removeEventListener("storage",load);window.removeEventListener("pageshow",load)};
  },[]);
  function write(transform:(a:Sale[])=>Sale[]){
    const current=readSales(localStorage.getItem(ledgerKey));
    const next=transform(current);
    const data=JSON.stringify(next);
    readSales(data);
    localStorage.setItem(ledgerKey,data);R(next);E("");
    window.dispatchEvent(new Event("rare-ledger-change"));
  }
  function save(s:Sale){
    s.gearId=linkSale(localStorage,texts[index],s.league,tracked?.id);
    write(a=>{
      if(a.length>=500)throw Error("Ledger full. Remove an old record.");
      if(duplicate(a,s))throw Error("This sale is already saved.");
      return [s,...a];
    });
  }
  function update(r:Sale,patch:Partial<Sale>){
    write(a=>{
      if(!a.some(x=>x.id===r.id&&x.receipt===r.receipt&&x.unlinked===r.unlinked&&!!x.shared===!!r.shared))throw Error("Ledger changed. Refresh first.");
      if("cost" in patch&&a.find(x=>x.id===r.id)?.cost!==r.cost)throw Error("Cost changed. Refresh first.");
      return a.map(x=>x.id===r.id?{...x,...patch}:x);
    });
  }
  async function share(r:Sale,withdraw=false){
    if(!confirm(withdraw?"Withdraw this report? Your local record will remain.":
      "Share this real sale for 30 UTC days? Sends group fingerprints for exact and similar comparisons, date, price and random receipt. A network hash limits duplicates. Only share completed sales you can confirm."))return;
    B(true);E("");
    try{
      const receipt=r.receipt??crypto.randomUUID();
      if(withdraw){
        await community({action:"withdraw",receipt});
        update(r,{receipt:undefined,shared:false});
      }else{
        const groups=await matchGroups(r);
        filter(false);
        if(!r.receipt)update(r,{receipt,shared:false});
        try{await community({action:"share",...groups,amount:r.amount,day:r.day,receipt,consent:true})}
        catch(e){
          if(!r.receipt&&e instanceof Error&&"rejected" in e&&e.rejected)update({...r,receipt},{receipt:undefined});
          throw e;
        }
        update({...r,receipt},{shared:true});
        window.rareEvent?.("rare_sale_shared");
      }
    }catch(e){E(msg(e))}finally{B(false)}
  }
  return <section id="sales" className="space-y-4 scroll-mt-24 border-t border-zinc-700 pt-7">
    <h2 className="text-2xl font-black text-white">Rare gear · prices &amp; sales</h2>
    {item?<>{!hub&&<label className="block">Analyze candidate<select className={input} value={index} onChange={e=>I(Number(e.target.value))}>
      {items.map((it,i)=>it&&<option key={i} value={i}>#{i+1} · {it.name}</option>)}
      </select></label>}
      <Entry key={JSON.stringify([index,tracked?.id,texts[index]])} item={item} text={texts[index]} tracked={tracked} save={save}/></>:
      !hub&&<p>Paste your own identified rare in New rare above. Demo items cannot be recorded. Your ledger is available below.</p>}
    {!hub?<HistoryImport rows={rows} save={batch=>write(a=>{
      if(a.length+batch.length>500)throw Error("Not enough ledger space.");
      if(batch.some(r=>duplicate(a,r)))throw Error("Ledger changed. Review the preview again.");
      return [...batch,...a];
    })}/>:<a href="/tools/rare-gear#import-sales" className="inline-block text-cyan-200 underline">Import completed sales →</a>}
    <section id="ledger" className={box+" scroll-mt-24"}>
      <h3 className="text-lg font-bold text-white">Private sales ledger · {rows.length}/500</h3>
      <p>Saved on this device only unless you share a report. Withdraw before clearing browser data. <a className="underline" href="/privacy">Privacy</a></p>
      {error&&<p role="alert" className="text-amber-200">{error}</p>}
      {rows.length>0&&<details><summary className="cursor-pointer text-cyan-200">Daily proceeds (UTC)</summary>
        {daily(rows).map(([k,v])=><p key={k} className="break-words">{k} · {v}</p>)}</details>}
      <label className="block"><input type="checkbox" checked={pending} onChange={e=>filter(e.target.checked)}/> Ready to share only ({rows.filter(r=>eligible(r)).length})</label>
      <p>Each confirmed sale helps players compare similar gear. Sharing is optional. Only the last 30 UTC days count.</p>
      {rows.filter(r=>!pending||eligible(r)).map(r=><article key={r.id} className="space-y-2 border-t border-zinc-700 pt-3 break-words">
        <h4 className="font-bold text-white">{r.name} · {r.amount} {r.unit}</h4>
        <details key={String(r.cost)}>
          <summary className="cursor-pointer text-cyan-200">{r.cost===undefined?"Add cost to track profit":"Cost "+r.cost+" · Profit "+(Math.round((r.amount-r.cost)*1000)/1000)+" "+r.unit+" · Edit"}</summary>
          <form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={e=>{
            e.preventDefault();
            const raw=String(new FormData(e.currentTarget).get("cost")??"").trim();
            const cost=raw===""?undefined:/^0(?:\.0{1,3})?$/.test(raw)?0:price(raw);
            if(cost===null){E("Cost must be non-negative with up to 7 whole digits and 3 decimals.");return}
            try{update(r,{cost})}catch(err){E(msg(err))}
          }}>
            <label>Total cost · {r.unit}<input name="cost" inputMode="decimal" className={input} defaultValue={r.cost} placeholder="Unknown"/></label>
            <button disabled={busy} className={btn}>Save cost</button>
          </form>
          <p>Include crafting costs in the sale currency. Use 0 for a free drop or leave blank for unknown. Cost stays private.</p>
        </details>
        <p>{r.day} · {r.league} · {r.base} · {r.shared?"Shared":r.receipt?"Share unconfirmed":"Private"}</p>
        {r.unlinked?<p>Imported · private only. {hub?"Open the matching saved item via Price / record sale to attach rolls.":"To attach rolls, paste this rare above and check its name."}</p>:
        <details><summary className="cursor-pointer">{rolls(r)||"Item lines"}</summary>{r.mods.map((m,i)=><p key={i}>{m}</p>)}</details>}
        <div className="flex flex-wrap gap-2">
          {r.unlinked&&item&&(!tracked||tracked.league.toLowerCase()===r.league.toLowerCase())&&item.name.toLowerCase()===r.name.toLowerCase()&&<button className={btn} disabled={busy} onClick={()=>{
            if(!confirm("Confirm this is the sold "+item.name+" ("+item.base+") with these rolls: "+rolls(item)+"?"))return;
            try{update(r,{gearId:linkSale(localStorage,texts[index],r.league,tracked?.id),unlinked:false,base:item.base,slot:item.slot,values:item.values,mods:[...item.counted,...item.other]})}catch(e){E(msg(e))}
          }}>Attach {item.base}</button>}
          {(eligible(r)||(!r.shared&&r.receipt))&&<button className={btn} disabled={busy} onClick={()=>share(r)}>{r.receipt?"Retry share":"Share report"}</button>}
          {r.receipt&&<button className={btn} disabled={busy} onClick={()=>share(r,true)}>Withdraw</button>}
          {!r.shared&&<button className={btn} disabled={busy} onClick={()=>{
            if(!confirm(r.receipt?"This loses the receipt for an unconfirmed report. Withdraw first if the request may have reached the server. Delete locally?":"Delete this private record?"))return;
            try{write(a=>a.filter(x=>x.id!==r.id||x.receipt!==r.receipt||x.shared))}catch(e){E(msg(e))}
          }}>Delete locally</button>}
        </div>
      </article>)}
    </section>
  </section>
}

function HistoryImport({rows,save}:{rows:Sale[];save:(a:Sale[])=>void}){
  const [raw,T]=useState(""),[league,L]=useState(""),[day,D]=useState("");
  const [skip,K]=useState<number[]>([]),[note,N]=useState(""),[busy,B]=useState(false);
  let preview:ImportRow[]=[],error="";
  try{preview=previewSales(raw,league,day,rows,skip)}catch(e){error=msg(e)}
  const valid=preview.flatMap(r=>r.sale?[r.sale]:[]);
  const remaining=500-rows.length;
  function replace(s:string){T(s);K([]);N("")}
  async function load(file:File){
    if(raw&&!confirm("Replace the current preview? Saved sales are unaffected."))return;
    B(true);N("Reading locally…");
    try{
      const image=file.type.startsWith("image/");
      if(!image&&file.size>128000)throw Error("Use a smaller UTF-8 text file.");
      const data=image?await scan(file):await file.text();
      if(!data.trim()||data.includes("\u0000"))throw Error("No readable rows. Try plain text.");
      replace(data);N("Verify item names, amounts, dates and currencies before saving.");
    }catch(e){N(msg(e))}finally{B(false)}
  }
  function submit(){
    if(!valid.length||valid.length>remaining||!confirm("Save "+valid.length+" completed sales privately? "+(preview.length-valid.length)+" skipped. Check same-day duplicates and all OCR results first."))return;
    try{
      save(valid.map(s=>({...s,id:crypto.randomUUID()})));
      window.rareEvent?.("rare_sales_import");
      replace("");N("Imported "+valid.length+" private sales. Skipped "+(preview.length-valid.length)+". Nothing shared.");
    }catch(e){N(msg(e))}
  }
  return <section id="import-sales" className={box+" scroll-mt-24"}>
    <h3 className="text-xl font-bold text-white">Import sales history</h3>
    <p>Use your completed sales only. Import up to 100 rows at a time without a tooltip. Files stay in this browser. Currency icons need manual entry.</p>
    <label className="block">Choose CSV, TSV, text or a cropped English screenshot
      <input type="file" className="mt-2 block w-full" disabled={busy} accept=".csv,.tsv,.txt,image/png,image/jpeg,image/webp" onChange={e=>{
        const file=e.target.files?.[0];e.target.value="";if(file)void load(file)
      }}/>
    </label>
    <p>CSV columns: date, league, name, amount, currency. For short rows like “Iron Loop 25 Exalted”, set the two defaults below. Use Exalted, Divine or Chaos.</p>
    <div className="grid gap-3 sm:grid-cols-2">
      <label>Default league<input className={input} value={league} maxLength={64} onChange={e=>{L(e.target.value);N("")}}/></label>
      <label>Default sale date (UTC)<input className={input} type="date" max={dayNow()} value={day} onChange={e=>{D(e.target.value);N("")}}/></label>
    </div>
    <label className="block">Paste or correct sales rows<textarea disabled={busy} rows={3} className={input} value={raw} onChange={e=>replace(e.target.value)} placeholder="2026-12-01,Standard,Iron Loop,25,Exalted"/></label>
    {error&&<p role="alert" className="text-rose-200">{error}</p>}
    {!!preview.length&&<>
      <p className="text-cyan-200">{valid.length} ready · {preview.length-valid.length} skipped · {remaining} spaces left</p>
      <p>Same name, date, league, currency and amount count once. Editing the text resets row selection.</p>
      <div className="max-h-72 overflow-auto">{preview.map(r=><label key={r.line} className="flex items-start gap-3 border-t border-zinc-700 py-2">
        <input type="checkbox" className="mt-1" checked={!skip.includes(r.line)} onChange={e=>K(e.target.checked?skip.filter(n=>n!==r.line):[...skip,r.line])}/>
        <span className="min-w-0 break-words">#{r.line} · {r.sale?[r.sale.day,r.sale.league,r.sale.name,r.sale.amount+" "+r.sale.unit].join(" · "):r.raw}
          {r.error&&<span className="block text-amber-200">Skipped · {r.error}</span>}</span>
      </label>)}</div>
      {daily(valid).map(([k,v])=><p key={k} className="break-words">{k} · {v}</p>)}
      <button className={btn} disabled={busy||!valid.length||valid.length>remaining} onClick={submit}>Import {valid.length} private sales</button>
    </>}
    <p role="status" className="text-cyan-200">{note}</p>
  </section>
}
