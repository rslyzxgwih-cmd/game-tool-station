import {createClient,type Client} from "@libsql/client";
import {initPool,pool,poolConfig} from "@/lib/rarePool";

export const runtime="nodejs";
let database:Promise<Client>|undefined;
const reply=(error:string,status:number)=>Response.json({error},{status});
export async function POST(req:Request){
  const origin=req.headers.get("origin");
  const host=req.headers.get("host");
  const loopback=!!host&&/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  const expected=(loopback&&!process.env.VERCEL?"http://":"https://")+host;
  if(!host||origin!==expected||req.headers.get("content-type")!=="application/json")return reply("Same-site JSON required.",403);
  const length=Number(req.headers.get("content-length"));
  if(!length||length>1024)return reply("Invalid size.",413);
  let body;
  try{body=await req.json()}catch{return reply("Invalid request.",400)}
  if(!body||typeof body!=="object")return reply("Invalid request.",400);
  const {url,authToken,secret}=poolConfig(process.env);
  const {VERCEL}=process.env;
  const local=!VERCEL&&url?.startsWith("file:")&&loopback;
  const address=local?"local":VERCEL?req.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim():null;
  if(!url||!secret||secret.length<32||!address||(!local&&(!url.startsWith("libsql://")||!authToken)))
    return reply("Community database offline. Personal records stay on this device.",503);
  try{
    if(!database)database=(async()=>{
      const client=createClient({url,authToken});
      await initPool(client);
      return client;
    })().catch(e=>{database=undefined;throw e});
    const {status,data}=await pool(await database,secret,address,body);
    return Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
  }catch{return reply("Community database unavailable. Try again later.",503)}
}
