import { ratesFrom } from "@/lib/marketBudget";
import { categories, leaguesFrom, quotesFrom } from "@/lib/market";

const root = "https://api.poe2scout.com/poe2/Leagues";
async function read(url:string) {
  const response = await fetch(url, {next:{revalidate:900}, signal:AbortSignal.timeout(8000), redirect:"error"});
  if(!response.ok) throw Error("Market unavailable");
  return response.json();
}

export async function GET(request:Request) {
  const params = new URL(request.url).searchParams;
  const category = params.get("category") ?? "weapon";
  const invalid = () => Response.json({error:"Invalid selection"},{status:400});
  if(category!=="currency" && !Object.hasOwn(categories,category)) return invalid();
  try {
    const leagues=leaguesFrom(await read(root));
    if(!leagues.length) throw Error();
    const league=params.get("league") || leagues[0];
    if(!leagues.includes(league)) return invalid();
    if(category==="currency"){
      const result=await read(root+"/"+encodeURIComponent(league)+"/Currencies/ByCategory?category=currency&perPage=250&dataPoints=7&frequencyHours=24&referenceCurrency=exalted");
      return Response.json({league,rates:ratesFrom(result.Items,Date.now())},{headers:{"Cache-Control":"public, max-age=60, s-maxage=300"}});
    }
    const url=root+"/"+encodeURIComponent(league)+"/Uniques/ByCategory?category="+category+
      "&perPage=250&dataPoints=7&frequencyHours=24&referenceCurrency=exalted";
    const first=await read(url);
    if(first.Total===0 && Array.isArray(first.Items) && !first.Items.length)
      return Response.json({leagues,league,category,rows:[]});
    if(!Number.isInteger(first.Pages) || first.Pages<1 || first.Pages>5) throw Error();
    const rest=await Promise.all(Array.from({length:first.Pages-1},(_,i)=>read(url+"&page="+(i+2))));
    const items=[first,...rest].flatMap(page=>page.Items);
    if(items.length!==first.Total) throw Error();
    const rows=quotesFrom(items,Date.now());
    if(new Set(rows.map(r=>r.id)).size!==rows.length) throw Error();
    return Response.json({leagues,league,category,rows},{headers:{"Cache-Control":"public, max-age=60, s-maxage=300"}});
  } catch {
    return Response.json({error:"Price data unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
