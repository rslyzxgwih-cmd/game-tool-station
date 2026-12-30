import type {Client} from "@libsql/client";
import {createHash,createHmac} from "node:crypto";
import {summary,validDay,price} from "./rareSales";

// 仅正式环境接受 RARE 连接。整组取值，禁止与其他数据库交叉拼接。
export function poolConfig(env:Record<string,string|undefined>){
  const {RARE_TURSO_DATABASE_URL:url,RARE_TURSO_AUTH_TOKEN:authToken}=env;
  if(!url&&!authToken)return {url:env.RARE_DB_URL,authToken:env.RARE_DB_TOKEN,secret:env.RARE_POOL_SECRET};
  if(env.VERCEL_ENV!=="production"||!env.VERCEL||!url||!authToken||
    url!=="libsql://poe2-rare-sales-prod-vercel-icfg-6zhoo2vquyddcrz86pa4ajnc.aws-us-east-1.turso.io")
    return {url:undefined,authToken:undefined,secret:undefined};
  const secret=env.RARE_POOL_SECRET||createHmac("sha256",authToken).update("poe2-rare-sales/network/v1").digest("hex");
  return {url,authToken,secret};
}

export async function initPool(db:Client){
  await db.batch([
    "CREATE TABLE IF NOT EXISTS rare_sales_v1 (receipt TEXT PRIMARY KEY, bucket TEXT NOT NULL, source TEXT NOT NULL, sold TEXT NOT NULL, amount REAL NOT NULL, recorded INTEGER NOT NULL, UNIQUE(bucket,source))",
    "CREATE INDEX IF NOT EXISTS rare_limit ON rare_sales_v1(source,recorded)",
    "CREATE INDEX IF NOT EXISTS rare_expiry ON rare_sales_v1(sold)",
    "CREATE TABLE IF NOT EXISTS rare_groups_v2 (receipt TEXT PRIMARY KEY, similar TEXT NOT NULL, family TEXT NOT NULL)",
    "CREATE INDEX IF NOT EXISTS rare_similar_v2 ON rare_groups_v2(similar)",
    "CREATE INDEX IF NOT EXISTS rare_family_v2 ON rare_groups_v2(family)",
    "CREATE TRIGGER IF NOT EXISTS rare_group_cleanup AFTER DELETE ON rare_sales_v1 BEGIN DELETE FROM rare_groups_v2 WHERE receipt=OLD.receipt; END"
  ],"write");
}
export function aggregate(values:number[]){
  if(values.length<5)return null;
  const median=summary(values)!.median;
  const kept=values.filter(n=>n>=median/4 && n<=median*4);
  return kept.length<5?null:summary(kept);
}
export async function pool(db:Client,secret:string,address:string,body:Record<string,unknown>){
  const {action,bucket,receipt,amount,day,consent,similar,family,legacy}=body;
  const reject=(error:string,status=400)=>({status,data:{error}});
  const hash=(s:string)=>createHmac("sha256",secret).update(s).digest("hex");
  const source=hash("source:"+address);
  const now=Date.now(), cutoff=new Date(now-29*86400000).toISOString().slice(0,10);
  if(action!=="lookup"&&action!=="share"&&action!=="withdraw")return reject("Unknown request.");
  if(action!=="withdraw"&&(typeof bucket!=="string"||!/^[0-9a-f]{64}$/.test(bucket)))return reject("Invalid group.");
  const wide=similar!==undefined||family!==undefined;
  const valid=(v:unknown)=>typeof v==="string"&&/^[0-9a-f]{64}$/.test(v);
  if(wide&&(!valid(similar)||!valid(family)||new Set([bucket,similar,family]).size!==3))return reject("Invalid matching groups.");
  if(legacy!==undefined&&(!valid(legacy)||action!=="lookup"))return reject("Invalid legacy request.");
  if(action==="lookup"){
    const tiers=[["exact",bucket],["similar",similar],["family",family],["legacy",legacy]] as const;
    for(const [tier,key] of tiers){
      if(!key)continue;
      // 先在每一层按网络来源去重，再过滤离群值和检查人数。各层绝不拼接。
      const sql=tier==="exact"||tier==="legacy"?
        "SELECT amount FROM rare_sales_v1 WHERE bucket=? AND sold>=? ORDER BY recorded DESC LIMIT 500":
        `SELECT amount FROM (SELECT s.amount,s.recorded,ROW_NUMBER() OVER(PARTITION BY s.source ORDER BY s.recorded DESC,s.receipt) AS rank
          FROM rare_groups_v2 g JOIN rare_sales_v1 s ON s.receipt=g.receipt
          WHERE g.${tier}=? AND s.sold>=?) WHERE rank=1 ORDER BY recorded DESC LIMIT 500`;
      const result=await db.execute({sql,args:[String(key),cutoff]});
      const stats=aggregate(result.rows.map(r=>Number(r.amount)));
      if(stats)return {status:200,data:{stats,tier}};
    }
    return {status:200,data:{stats:null,tier:null}};
  }
  if(typeof receipt!=="string"||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(receipt))return reject("Invalid receipt.");
  // 回执使用浏览器随机 UUID，不能随数据库凭据轮换而失去撤回能力。
  const token=createHash("sha256").update("receipt:"+receipt).digest("hex");
  if(action==="withdraw"){
    await db.execute({sql:"DELETE FROM rare_sales_v1 WHERE receipt=?",args:[token]});
    return {status:200,data:{ok:true}};
  }
  if(consent!==true||typeof day!=="string"||!validDay(day)||day<cutoff||typeof amount!=="number"||!price(String(amount)))return reject("Confirm a valid sale from the last 30 UTC days.");
  // 用同一写事务执行过期清理、频率限制和去重。重试相同回执不重复计数。
  const [, ,existing]=await db.batch([
    {sql:"DELETE FROM rare_sales_v1 WHERE sold<?",args:[cutoff]},
    {sql:"INSERT OR IGNORE INTO rare_sales_v1 SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM rare_sales_v1 WHERE source=? AND recorded>?)<12",
      args:[token,String(bucket),source,day,amount,now,source,now-86400000]},
    {sql:"SELECT 1 FROM rare_sales_v1 WHERE receipt=? AND bucket=? AND sold=? AND amount=?",args:[token,String(bucket),day,amount]},
    ...(wide?[{sql:"INSERT OR IGNORE INTO rare_groups_v2 SELECT receipt,?,? FROM rare_sales_v1 WHERE receipt=? AND bucket=? AND sold=? AND amount=?",
      args:[String(similar),String(family),token,String(bucket),day,amount]}]:[])
  ],"write");
  return existing.rows.length?{status:200,data:{ok:true}}:reject("Already contributed to this group or daily limit reached.",409);
}
