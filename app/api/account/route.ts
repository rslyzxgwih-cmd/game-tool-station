import {NextRequest,NextResponse} from "next/server";
import {createClient,type Client} from "@libsql/client";
import {randomUUID} from "node:crypto";
import {poolConfig} from "@/lib/rarePool";
import {hash,token,login,prepare,identify,readSlot,writeSlot,expiry,pending,grant,linkOrder} from "@/lib/accountStore";
import {authorize,googleSubject,newOrder,captureOrder} from "@/lib/accountProviders";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const origin=process.env.GEAR_ACCOUNT_ORIGIN;
const local=origin==="http://localhost:3000"&&!process.env.VERCEL;
const config=poolConfig(process.env);
const ready=!!(process.env.GOOGLE_CLIENT_ID&&process.env.GOOGLE_CLIENT_SECRET&&config.url&&
  (local&&config.url.startsWith("file:")||origin==="https://poe2startertools.com"&&process.env.VERCEL_ENV==="production"&&process.env.RARE_TURSO_DATABASE_URL&&config.authToken));
const sandbox=!!(local&&process.env.PAYPAL_SANDBOX_CLIENT_ID&&process.env.PAYPAL_SANDBOX_SECRET);
// 开发服务器重新加载路由模块时保留同一内存库。正式数据库不使用此缓存。
type Connection={client?:Promise<Client>};
const localRuntime=globalThis as typeof globalThis & {poe2GearMemory?:Connection};
const connection:Connection=local&&config.url==="file::memory:"
  ? (localRuntime.poe2GearMemory??={}) : {};
function database(){
  return connection.client??=prepare(createClient({url:config.url!,authToken:config.authToken})).catch(e=>{connection.client=undefined;throw e});
}
const headers={"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"};
const reply=(body:object,status=200)=>NextResponse.json(body,{headers,status});
const fail=(status=400)=>reply({error:"Account request unavailable. Refresh and try again."},status);
const cookie=(maxAge:number)=>({path:"/",sameSite:"lax" as const,httpOnly:true,secure:!local,maxAge});
const name=local?"gear_session":"__Host-gear_session";
const state=local?"gear_state":"__Host-gear_state";
const order=local?"gear_order":"__Host-gear_order";
const returned=local?"gear_returned":"__Host-gear_returned";
function back(status:string){
  return NextResponse.redirect(origin+"/tools/my-gear#"+status,{status:303,headers});
}
export async function GET(req:NextRequest){
  if(!ready)return fail(404);
  const q=req.nextUrl.searchParams;
  if(q.has("payment")){
    const ref=req.cookies.get(order)?.value;
    if(!sandbox||!ref||q.get("token")!==ref)return back("payment-cancelled");
    const approved=q.get("payment")==="approved";
    const res=back(approved?"approve-sandbox":"payment-cancelled");
    res.cookies.set(returned,approved?ref:"",cookie(approved?86400:0));
    if(!approved)res.cookies.set(order,"",cookie(0));
    return res;
  }
  const nonce=req.cookies.get(state)?.value,code=q.get("code");
  if(!nonce||q.getAll("state").length!==1||q.get("state")!==hash(nonce))return back("login-stale");
  // 只清理本次登录，过期标签页的回调不能中断新登录。
  const failed=(reason="login-failed")=>{
    const res=back(reason);
    res.cookies.set(state,"",cookie(0));
    return res;
  };
  if(!code||q.has("error")||q.getAll("code").length!==1)return failed();
  let subject:string;
  try{subject=await googleSubject(origin!,nonce,code)}
  catch{return failed("login-provider")}
  try{
    const session=await login(await database(),subject,Date.now());
    const res=back("account");
    res.cookies.set(name,session,cookie(604800));res.cookies.set(state,"",cookie(0));
    return res;
  }catch{return failed("login-store")}
}
export async function POST(req:NextRequest){
  if(req.headers.get("origin")!==origin||req.headers.get("content-type")!=="application/json"||!ready)
    return ready?fail(403):reply({available:false});
  const length=Number(req.headers.get("content-length"));
  if(!Number.isInteger(length)||length<1||length>270000)return fail(413);
  try{
    const {action,slot=0,version,items,binding}=await req.json();
    const session=req.cookies.get(name)?.value??"";
    if(action==="adFree"&&(!sandbox||!session))return reply({until:0});
    if(action==="login"){
      const nonce=token(),res=reply({url:authorize(origin!,nonce)});
      res.cookies.set(state,nonce,cookie(600));return res;
    }
    const db=await database(),now=Date.now();
    const owner=await identify(db,session,now);
    if(action==="adFree")return reply({until:owner?await expiry(db,owner):0});
    if(!owner)return action==="status"?reply({available:true,signed:false}):fail(401);
    const current=hash("gear-tab:"+session);
    if(action!=="status"&&binding!==current)return reply({error:"Account changed. Refresh before continuing."},401);
    if(action==="logout"||action==="delete"){
      if(action==="delete"){
        await db.batch(["gear_slots","gear_sessions","gear_sandbox"].map(table=>({sql:"DELETE FROM "+table+" WHERE owner=?",args:[owner]})),"write");
      }else await db.execute({sql:"DELETE FROM gear_sessions WHERE digest=?",args:[hash(session)]});
      const res=reply({available:true,signed:false});
      for(const k of [name,state,order,returned])res.cookies.set(k,"",cookie(0));
      return res;
    }
    if(!Number.isInteger(slot)||slot<0||slot>2)return fail();
    const ref=req.cookies.get(order)?.value;
    const awaiting=!!(sandbox&&ref&&req.cookies.get(returned)?.value===ref&&await pending(db,owner,ref,now)&&await expiry(db,owner)<=now);
    if(action==="checkout"&&sandbox){
      if(awaiting||await expiry(db,owner)>now)return fail(409);
      const result=await newOrder(origin!,randomUUID());
      await linkOrder(db,owner,result.ref,now);
      const res=reply({url:result.url});res.cookies.set(order,result.ref,cookie(86400));
      res.cookies.set(returned,"",cookie(0));return res;
    }
    if(action==="capture"&&sandbox){
      if(!ref||!awaiting||!await captureOrder(ref)||!await grant(db,owner,ref,now))return fail(409);
    }else if(action==="save"){
      if(typeof version!=="string"||!Array.isArray(items)||(!sandbox&&slot&&items.length))return fail();
      if(!await writeSlot(db,owner,slot,version,items,now))return reply({error:"Cloud slot changed or locked. Refresh before saving."},409);
    }else if(action!=="status")return fail();
    const data=await readSlot(db,owner,slot);
    const res=reply({available:true,signed:true,binding:current,sandbox,awaiting:awaiting&&action!=="capture",until:sandbox?await expiry(db,owner):0,slot,...data});
    if(action==="capture"){
      for(const k of [order,returned])res.cookies.set(k,"",cookie(0));
    }
    return res;
  }catch{return fail(503)}
}
