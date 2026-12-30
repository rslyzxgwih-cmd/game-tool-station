import type {Client} from "@libsql/client";
import {createHash,randomBytes} from "node:crypto";
import {cloudItems} from "./gearCloud";
export const token=()=>randomBytes(32).toString("base64url");
export const hash=(s:string)=>createHash("sha256").update(s).digest("base64url");
const day=86400000;
export async function prepare(db:Client){
  await db.batch([
    "CREATE TABLE IF NOT EXISTS gear_sessions (digest TEXT PRIMARY KEY, owner TEXT NOT NULL, expires INTEGER NOT NULL)",
    "CREATE INDEX IF NOT EXISTS gear_expiry ON gear_sessions(expires)",
    "CREATE TABLE IF NOT EXISTS gear_slots (owner TEXT NOT NULL, slot INTEGER NOT NULL, version TEXT NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL, PRIMARY KEY(owner,slot))",
    "CREATE TABLE IF NOT EXISTS gear_sandbox (ref TEXT PRIMARY KEY, owner TEXT NOT NULL, created INTEGER NOT NULL, paid INTEGER)",
    "CREATE INDEX IF NOT EXISTS gear_buyer ON gear_sandbox(owner,paid)"
  ],"write");
  return db;
}
export async function login(db:Client,subject:string,now:number){
  const session=token();
  await db.batch([{sql:"DELETE FROM gear_sessions WHERE expires<=?",args:[now]},
    {sql:"INSERT INTO gear_sessions VALUES(?,?,?)",args:[hash(session),hash("google:"+subject),now+7*day]}],"write");
  return session;
}
export async function identify(db:Client,session:string,now:number){
  if(!session)return;
  const user=(await db.execute({sql:"SELECT owner FROM gear_sessions WHERE digest=? AND expires>?",args:[hash(session),now]})).rows[0];
  return user?String(user.owner):undefined;
}
export async function expiry(db:Client,owner:string){
  const r=await db.execute({sql:"SELECT MAX(paid) AS last FROM gear_sandbox WHERE owner=?",args:[owner]});
  return r.rows[0]?.last?Number(r.rows[0].last)+30*day:0;
}
export async function readSlot(db:Client,owner:string,slot:number){
  const r=(await db.execute({sql:"SELECT data,version,updated FROM gear_slots WHERE owner=? AND slot=?",args:[owner,slot]})).rows[0];
  return r?{items:cloudItems(JSON.parse(String(r.data))),version:String(r.version),updated:Number(r.updated)}:{items:[],version:"",updated:0};
}
export async function writeSlot(db:Client,owner:string,slot:number,version:string,items:unknown,now:number){
  if(!Number.isInteger(slot)||slot<0||slot>2)return false;
  const clean=cloudItems(items);
  if(clean.length&&slot>0&&await expiry(db,owner)<=now)return false;
  const data=JSON.stringify(clean);
  const result=await db.execute(version?
    {sql:"UPDATE gear_slots SET data=?,version=?,updated=? WHERE owner=? AND slot=? AND version=?",args:[data,token(),now,owner,slot,version]}:
    {sql:"INSERT OR IGNORE INTO gear_slots VALUES(?,?,?,?,?)",args:[owner,slot,token(),data,now]});
  return result.rowsAffected===1;
}
export async function linkOrder(db:Client,owner:string,ref:string,now:number){
  await db.batch([{sql:"DELETE FROM gear_sandbox WHERE created<? AND paid IS NULL",args:[now-day]},
    {sql:"INSERT INTO gear_sandbox(ref,owner,created) VALUES(?,?,?)",args:[ref,owner,now]}],"write");
}
export async function pending(db:Client,owner:string,ref:string,now:number){
  return !!(await db.execute({sql:"SELECT 1 FROM gear_sandbox WHERE ref=? AND owner=? AND created>? AND paid IS NULL",args:[ref,owner,now-day]})).rows.length;
}
export async function grant(db:Client,owner:string,ref:string,now:number){
  const r=await db.execute({sql:"UPDATE gear_sandbox SET paid=? WHERE ref=? AND owner=? AND created>? AND paid IS NULL",args:[now,ref,owner,now-day]});
  return r.rowsAffected===1;
}
