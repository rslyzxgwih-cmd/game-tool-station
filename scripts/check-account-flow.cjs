const assert=require("node:assert/strict"),ts=require("typescript"),fs=require("node:fs");
const {NextRequest}=require("next/server");
const origin="http://localhost:3000",path=origin+"/api/account";
// 隔离外部依赖，只执行内存测试。测试账号和订单均为模拟数据。
for(const key of ["VERCEL","RARE_TURSO_DATABASE_URL","RARE_TURSO_AUTH_TOKEN","RARE_DB_TOKEN"])delete process.env[key];
Object.assign(process.env,{GEAR_ACCOUNT_ORIGIN:origin,GOOGLE_CLIENT_ID:"mock",GOOGLE_CLIENT_SECRET:"mock",
  PAYPAL_SANDBOX_CLIENT_ID:"mock",PAYPAL_SANDBOX_SECRET:"mock",RARE_DB_URL:"file::memory:"});
require.extensions[".ts"]=(m,file)=>{
  const src=fs.readFileSync(file,"utf8").replaceAll('from "@/lib/','from "../../../src/lib/');
  m._compile(ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,file);
};
const routeFile=require.resolve("../app/api/account/route.ts");
let {GET,POST}=require(routeFile);
const jar=new Map();
const cookies=()=>Array.from(jar,([k,v])=>k+"="+v).join("; ");
function receive(res){
  for(const c of res.cookies.getAll()){
    assert(c.httpOnly);
    if(c.value)jar.set(c.name,c.value);else jar.delete(c.name);
  }
}
let binding;
async function post(action,options={},expected=200){
  const body=JSON.stringify({action,binding,...options});
  const res=await POST(new NextRequest(path,{method:"POST",body,headers:{origin,cookie:cookies(),
    "content-length":String(Buffer.byteLength(body)),"content-type":"application/json"}}));
  assert.equal(res.status,expected,action);
  receive(res);
  const json=await res.json();
  if(json.binding)binding=json.binding;
  return json;
}
async function redirect(query,hash){
  const res=await GET(new NextRequest(path+"?"+query,{headers:{cookie:cookies()}}));
  assert.equal(res.status,303);
  assert.equal(res.headers.get("location"),origin+"/tools/my-gear#"+hash);
  receive(res);
}
let orders=0,captures=0;
global.fetch=async url=>{
  if(url.endsWith("/token"))return Response.json({access_token:"mock"});
  if(url.endsWith("/userinfo"))return Response.json({sub:"mock-player"});
  if(url.endsWith("/orders")){
    const id="TESTORDER0000"+(++orders);
    return Response.json({id,links:[{rel:"payer-action",href:"https://www.sandbox.paypal.com/checkoutnow?token="+id}]});
  }
  if(url.endsWith("/capture")){
    captures++;
    return Response.json({id:jar.get("gear_order"),status:"COMPLETED",purchase_units:[{payments:{captures:[{status:"COMPLETED",amount:{value:"1.00",currency_code:"USD"}}]}}]});
  }
  throw Error("Unexpected provider");
};
(async()=>{
  assert.equal((await post("status")).signed,false);
  const stateOf=async()=>new URL((await post("login")).url).searchParams.get("state");
  const old=await stateOf(),current=await stateOf();
  await redirect("code=test&state="+old,"login-stale");
  assert(jar.has("gear_state"));
  await redirect("error=access_denied&state="+current,"login-failed");
  assert(!jar.has("gear_state"));
  await redirect("code=test&state="+current,"login-stale");
  const normal=global.fetch;
  global.fetch=async()=>new Response(null,{status:503});
  await redirect("code=test&state="+await stateOf(),"login-provider");
  assert(!jar.has("gear_state")&&!jar.has("gear_session"));
  global.fetch=normal;
  for(const query of ["code=test&code=extra","code=test&error=access_denied"]){
    await redirect(query+"&state="+await stateOf(),"login-failed");
    assert(!jar.has("gear_state")&&!jar.has("gear_session"));
  }
  const start=await post("login");
  await redirect("code=test&state="+new URL(start.url).searchParams.get("state"),"account");
  delete require.cache[routeFile];
  ({GET,POST}=require(routeFile));
  assert.equal((await post("status")).signed,true,"本机路由热重载应保留会话");
  assert.equal((await post("status")).awaiting,false);
  await post("checkout");
  const first=jar.get("gear_order");
  await redirect("payment=cancel&token="+first,"payment-cancelled");
  assert(!jar.has("gear_order"));
  await post("capture",{},409);
  await post("checkout");
  const second=jar.get("gear_order");
  await redirect("payment=approved&token="+first,"payment-cancelled");
  assert.equal(jar.get("gear_order"),second);
  await post("capture",{},409);
  assert.equal(captures,0);
  await redirect("payment=approved&token="+second,"approve-sandbox");
  assert((await post("status")).awaiting);
  assert((await post("status")).awaiting);
  await post("checkout",{},409);
  const paid=await post("capture");
  assert(paid.until>Date.now()&&!paid.awaiting);
  const membership=await post("adFree");
  assert.deepEqual(Object.keys(membership),["until"]);
  assert.equal(membership.until,paid.until);
  assert(!jar.has("gear_order")&&!jar.has("gear_returned"));
  await post("capture",{},409);
  await post("checkout",{},409);
  assert.equal(captures,1);
  await post("delete");
  assert(!jar.size);
  assert.equal((await post("adFree")).until,0);
  console.log("Account callback and sandbox lifecycle PASS");
})().catch(e=>{console.error(e);process.exitCode=1});
