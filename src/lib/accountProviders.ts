import {hash} from "./accountStore";

async function json(url:string,init:RequestInit){
  const response=await fetch(url,{...init,redirect:"error",cache:"no-store",signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error("Provider unavailable");
  return response.json();
}
export function authorize(origin:string,nonce:string){
  const params=new URLSearchParams({client_id:process.env.GOOGLE_CLIENT_ID!,redirect_uri:origin+"/api/account",
    response_type:"code",scope:"openid",state:hash(nonce),code_challenge:hash("pkce"+nonce),code_challenge_method:"S256",prompt:"select_account"});
  return "https://accounts.google.com/o/oauth2/v2/auth?"+params;
}
export async function googleSubject(origin:string,nonce:string,code:string){
  const data=await json("https://oauth2.googleapis.com/token",{method:"POST",body:new URLSearchParams({
    client_id:process.env.GOOGLE_CLIENT_ID!,client_secret:process.env.GOOGLE_CLIENT_SECRET!,
    grant_type:"authorization_code",code,redirect_uri:origin+"/api/account",code_verifier:"pkce"+nonce})});
  if(typeof data.access_token!=="string"||!data.access_token)throw Error();
  const profile=await json("https://openidconnect.googleapis.com/v1/userinfo",{headers:{Authorization:"Bearer "+data.access_token}});
  if(typeof profile.sub!=="string"||!profile.sub||profile.sub.length>255)throw Error();
  return profile.sub;
}
const sandbox="https://api-m.sandbox.paypal.com";
const usd="1.00";
async function paypal(path:string,id:string,body:object){
  const basic=Buffer.from(process.env.PAYPAL_SANDBOX_CLIENT_ID+":"+process.env.PAYPAL_SANDBOX_SECRET).toString("base64");
  const token=await json(sandbox+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+basic},body:new URLSearchParams({grant_type:"client_credentials"})});
  if(!token.access_token)throw Error();
  return json(sandbox+"/v2/checkout/orders"+path,{method:"POST",headers:{Authorization:"Bearer "+token.access_token,
    "Content-Type":"application/json","PayPal-Request-Id":id,Prefer:"return=representation"},body:JSON.stringify(body)});
}
export async function newOrder(origin:string,id:string){
  const result=await paypal("",id,{intent:"CAPTURE",purchase_units:[{description:"Gear Plus · 30 days · sandbox",amount:{currency_code:"USD",value:usd}}],
    payment_source:{paypal:{experience_context:{shipping_preference:"NO_SHIPPING",return_url:origin+"/api/account?payment=approved",cancel_url:origin+"/api/account?payment=cancel"}}}});
  const url=new URL(result.links.find((x:{rel:string})=>x.rel==="payer-action"||x.rel==="approve").href);
  if(url.origin!=="https://www.sandbox.paypal.com"||url.username||url.password||
    typeof result.id!=="string"||!/^[A-Z0-9]{10,32}$/.test(result.id)||
    url.searchParams.getAll("token").length!==1||url.searchParams.get("token")!==result.id)throw Error();
  return {ref:String(result.id),url:url.href};
}
export async function captureOrder(ref:string){
  if(!/^[A-Z0-9]{10,32}$/.test(ref))return false;
  const order=await paypal("/"+ref+"/capture","gear-"+ref,{});
  const units=order.purchase_units;
  const captures=units?.[0]?.payments?.captures;
  const c=captures?.[0];
  return order.id===ref&&order.status==="COMPLETED"&&units?.length===1&&captures?.length===1&&
    c?.status==="COMPLETED"&&c.amount?.currency_code==="USD"&&c.amount?.value===usd;
}
