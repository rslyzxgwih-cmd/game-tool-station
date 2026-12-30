"use client";
import {useEffect,useState} from "react";
import {changeGear,readHub,hubKey,type Tracked} from "@/lib/gearHub";
import {ledgerKey,readSales} from "@/lib/rareSales";
import {cloudItems,mergeCloud} from "@/lib/gearCloud";

const btn="rounded-lg border border-zinc-600 px-3 py-2 hover:border-amber-200 disabled:opacity-40";
type Status={available:boolean;signed?:boolean;binding?:string;sandbox?:boolean;until:number;slot:number;updated:number;items:Tracked[];version:string};
const sold=()=>new Set(readSales(localStorage.getItem(ledgerKey)).flatMap(s=>s.gearId?[s.gearId]:[]));

export function GearAccount({refresh}:{refresh:()=>void}){
  const [account,set]=useState<Status>(),[busy,lock]=useState(false),[message,note]=useState("");
  const [approved,approve]=useState(false),[opened,open]=useState(false);
  async function run(action:string,slot=account?.slot??0){
    if(busy)return;
    lock(true);note("");
    try{
      let items:Tracked[]|undefined;
      if(action==="save"){
        const skip=sold();
        items=cloudItems(readHub(localStorage.getItem(hubKey)).filter(g=>!skip.has(g.id)));
        if(!items.length)throw Error("Save an unsold rare first.");
        if(!confirm("Replace this cloud slot with "+items.length+" unsold rares? This sends full tooltips, leagues, stages, dates and local IDs. Check the text for personal details first."))return;
      }
      if(action==="clear"){
        if(!confirm("Clear the selected cloud slot? Local gear stays on this device."))return;
        items=[];
      }
      if(action==="delete"&&!confirm("Delete all your cloud slots and sandbox membership and end all sessions? Local gear stays on this device."))return;
      const res=await fetch("/api/account",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action:action==="clear"?"save":action,slot,items,version:account?.version,binding:account?.binding}),signal:AbortSignal.timeout(25000)});
      const data=await res.json();
      if(!res.ok){
        if(res.status===401)set(undefined);
        throw Error(data.error||"Refresh account status.");
      }
      if(data.url){location.assign(data.url);return}
      set(data);approve(data.awaiting===true);
      if(["logout","delete","capture"].includes(action))window.dispatchEvent(new Event("gear-membership"));
      if(action==="capture"){approve(false);note("Sandbox access activated. No real payment.")}
      if(action==="save"||action==="clear")note("Cloud slot updated.");
      if(action==="delete"||action==="logout")note("Signed out. Local gear remains.");
    }catch(e){note(e instanceof Error?e.message:"Could not reach account service.")}
    finally{lock(false)}
  }
  useEffect(()=>{
    const h=location.hash;
    const issues=new Map([
      ["#login-stale","This sign-in expired or another tab started a new one. Check availability and sign in again."],
      ["#login-failed","Google sign-in did not complete. Check availability to try again."],
      ["#login-provider","Could not verify your Google account. Please try signing in again."],
      ["#login-store","Google verified your account, but the cloud save service could not start a session. Try again later."]
    ]);
    if(issues.has(h)||["#account","#approve-sandbox","#payment-cancelled"].includes(h)){
      open(true);
      if(issues.has(h))note(issues.get(h)!);
      if(h==="#payment-cancelled")note("Sandbox checkout cancelled.");
      history.replaceState(history.state,"",location.pathname+"#account");
      if(h==="#account"||h==="#approve-sandbox")void run("status",0);
    }
  },[]);
  async function restore(){
    if(!account?.signed)return;
    lock(true);
    try{
      const response=await fetch("/api/account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"status",slot:account.slot}),signal:AbortSignal.timeout(15000)});
      const current=await response.json();
      if(!response.ok||!current.signed||current.binding!==account.binding||current.version!==account.version){
        set(undefined);throw Error("Session or cloud slot changed. Check availability again.");
      }
      const skip=sold(),incoming=cloudItems(current.items);
      if(!confirm("Merge cloud items into this browser? Local copies win. Sales and withdrawal receipts are not synced."))return;
      let added=0;
      changeGear(localStorage,local=>{
        const next=mergeCloud(local,incoming,skip);added=next.length-local.length;return next;
      });
      refresh();note(added+" added · "+(incoming.length-added)+" duplicates or sold items skipped.");
    }catch(e){note(e instanceof Error?e.message:"Could not merge.")}finally{lock(false)}
  }
  const plus=!!account&&account.until>Date.now();
  return <details id="account" className="scroll-mt-24 space-y-3 rounded-xl border border-zinc-700 p-4" open={opened} onToggle={e=>{
    const visible=e.currentTarget.open;open(visible);if(visible&&!busy&&!account&&!message)void run("status");
  }}>
    <summary className="cursor-pointer font-semibold text-cyan-200">Account &amp; cloud saves</summary>
    <p>Sync unsold rares manually. Sales, costs, screenshots and withdrawal receipts stay on their original device. <a className="underline" href="/privacy">Privacy</a></p>
    <fieldset disabled={busy} className="min-w-0 space-y-3">
      {!account?<button className={btn} onClick={()=>run("status")}>Check availability</button>:
        !account.available?<p>Cloud saves are unavailable here. Local tools still work.</p>:
        !account.signed?<button className={btn} onClick={()=>run("login")}>Sign in with Google</button>:<>
        <div className="flex flex-wrap gap-2">
          <select className={btn+" bg-black"} aria-label="Cloud slot" value={account.slot} onChange={e=>run("status",+e.target.value)}>
            <option value="0">Main · free</option>
            {account.sandbox&&<><option value="1">Plus · 2</option><option value="2">Plus · 3</option></>}
          </select>
          <button className={btn} onClick={()=>run("status")}>Refresh slot</button>
          <button className={btn} onClick={()=>run("logout")}>Sign out</button>
        </div>
        <p>{account.items.length} cloud {account.items.length===1?"item":"items"} {account.updated>0&&"· "+new Date(account.updated).toISOString().slice(0,16)+" UTC"}</p>
        <div className="flex flex-wrap gap-2">
          <button className={btn} disabled={account.slot>0&&!plus} onClick={()=>run("save")}>Upload unsold gear</button>
          <button className={btn} disabled={!account.items.length} onClick={restore}>Merge into browser</button>
          <button className={btn} disabled={!account.items.length} onClick={()=>run("clear")}>Clear slot</button>
        </div>
        {account.sandbox&&<div className="space-y-2 border-t border-zinc-700 pt-3">
          <strong>Gear Plus · PayPal sandbox only</strong>
          <p>Two extra cloud slots for 30 days. Test amount USD 1.00 once. No real charge or automatic renewal. Existing slots remain readable after expiry.</p>
          {plus?<p>Sandbox access · Ad-free guides until {new Date(account.until).toISOString().slice(0,10)} UTC</p>:
            <button className={btn} onClick={()=>run(approved?"capture":"checkout")}>{approved?"Confirm sandbox payment":"Open PayPal sandbox"}</button>}
        </div>}
        <button className="text-rose-200 underline" onClick={()=>run("delete")}>Delete cloud account</button>
      </>}
    </fieldset>
    <p role="status">{busy?"Working…":message}</p>
  </details>
}
