const fs=require("node:fs"),assert=require("node:assert/strict"),ts=require("typescript");
function load(name,dependency){
  const ctx={exports:{},require:()=>dependency};
  require("node:vm").runInNewContext(ts.transpileModule(fs.readFileSync("src/lib/"+name+".ts","utf8"),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
  }).outputText,ctx);
  return ctx.exports;
}
const shelf=load("weaponShelf",load("weaponDps"));
const {shoppingRows,readPlan,savePlan,totals,listKey}=load("upgradePlan",shelf);
const [ex,div,chaos]=shelf.currencies;
const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
const row=(name,amount,unit=ex,bought=false)=>({name,amount,unit,bought});
const empty=readPlan(null);
const data=savePlan(storage,empty,{items:[row("Bow","0.1",ex,true),row("Boots","0.2"),row("Ring",""),row("Gloves","0"),row("Amulet","2",div)],budgets:{[ex]:"0.3",[div]:"0"}});
assert.equal(totals(data,ex).balance,0);
assert.equal(totals(data,ex).spent,0.1);
assert.equal(totals(data,ex).planned,0.2);
assert.equal(totals(data,ex).unknown,1);
assert.equal(totals(data,div).balance,-2);
assert.equal(totals(data,chaos).balance,null);
assert.throws(()=>savePlan(storage,empty,empty));
for(const bad of [row(" bow ","1"),row("Other","-1"),row("Other","1","gold"),row("Other","1",ex,1),row("","2")])
  assert.throws(()=>savePlan(storage,data,{...data,items:[...data.items,bad]}));
assert.throws(()=>savePlan(storage,data,{...data,budgets:{[ex]:"1.00001"}}));
assert.throws(()=>savePlan(storage,data,{...data,items:Array.from({length:51},(_,i)=>row(String(i),"1"))}));
assert.deepEqual(readPlan(store.get(listKey)),data);
const bought=savePlan(storage,data,{...data,items:data.items.map(i=>({...i,bought:true}))});
assert.equal(totals(bought,ex).spent,0.3);
assert.equal(totals(bought,ex).planned,0);
store.set(listKey,"broken");
assert.throws(()=>savePlan(storage,bought,empty));
assert.equal(store.get(listKey),"broken");
console.log("Gear shopping list checks passed");

const {nextUpgrade,upgradeQueue,reviewPrices}=load("upgradePlan",shelf);
const pick=(items,limit="10")=>nextUpgrade({items:items.map(i=>i.amount && !i.bought?{...i,quotes:[{amount:i.amount,at:100}]}:i),budgets:{[ex]:limit}},ex,100);
const essential={...row("Shield","8"),priority:"Essential"};
const small=row("Belt","3"),paid=row("Boots","3",ex,true);
assert.equal(pick([small,essential]).item.name,"Shield");
assert.equal(pick([small,essential,paid]).kind,"save");
assert.equal(pick([small,essential,paid]).remaining,-1);
assert.equal(pick([small,paid]).remaining,4);
assert.equal(pick([small,{...essential,amount:""}]).kind,"quote");
assert.equal(pick([small,{...paid,amount:""}]).kind,"receipt");
assert.equal(pick([small],"").kind,"budget");
assert.equal(pick([paid,row("Ring","1",div)]),null);
assert.equal(pick([row("Gem","0"),small],"0").kind,"ready");
assert.equal(pick([row("Bow","0.1",ex,true),row("Ring","0.2")],"0.3").remaining,0);
assert.equal(pick([small,{...row("Hat","1"),priority:"Optional"}]).item.name,"Belt");
assert.equal(pick([row("Hat","5"),small]).item.name,"Belt");
assert.equal(readPlan(JSON.stringify({items:[essential],budgets:{}})).items[0].priority,"Essential");
assert.throws(()=>readPlan(JSON.stringify({items:[{...essential,priority:"Other"}],budgets:{}})));
console.log("Priority, missing prices, paid targets and currency isolation passed");

const queuePlan={items:[small,paid,essential,row("Gem","1",div)],budgets:{[ex]:"10",[div]:"1"}};
const stepsFor=plan=>Array.from(upgradeQueue(plan,ex).steps,s=>[s.item.name,s.remaining]);
assert.deepEqual(stepsFor(queuePlan),[["Shield",-1],["Belt",-4]]);
assert.deepEqual(stepsFor(readPlan(JSON.stringify(queuePlan))),stepsFor(queuePlan));
assert.deepEqual(stepsFor({...queuePlan,items:[small,paid,{...essential,bought:true}]}),[["Belt",-4]]);
assert.deepEqual(stepsFor({...queuePlan,items:[small,{...essential,amount:""}]}),[["Shield",null],["Belt",null]]);
assert.deepEqual(stepsFor({...queuePlan,items:[small,{...paid,amount:""}]}),[["Belt",null]]);
assert.deepEqual(stepsFor({...queuePlan,budgets:{}}),[["Shield",null],["Belt",null]]);
assert.deepEqual(stepsFor({items:[row("A","0.1"),row("B","0.2")],budgets:{[ex]:"0.3"}}),[["A",0.2],["B",0]]);
assert.equal(upgradeQueue(queuePlan,div).steps[0].remaining,0);
assert.equal(queuePlan.items[0],small);

const revised=reviewPrices(queuePlan,new Map([["Boots","0"],["Shield","6.1"],["Belt","0.9"],["Gem","1.00"]]));
assert.equal(revised.changes.size,2);
assert.equal(revised.changes.get("Shield"),-1.9);
assert.equal(revised.preview.items[1],paid);
assert.deepEqual(stepsFor(revised.preview),[["Shield",0.9],["Belt",0]]);
assert.equal(essential.amount,"8");
for(const invalid of [""," ","-1","3.12345","1000000000","oops"]){
  const failed=reviewPrices(queuePlan,new Map([["Shield",invalid],["Belt","1"]]));
  assert.equal(failed.preview,null);
  assert(failed.invalid.has("Shield"));
}
const priced=reviewPrices(data,new Map([["Ring","0"],["Bow","9"]]));
assert.equal(priced.changes.get("Ring"),null);
assert.equal(totals(priced.preview,ex).unknown,0);
assert.equal(totals(priced.preview,ex).spent,0.1);
const cheaper=reviewPrices({items:[small,row("Hat","5")],budgets:{[ex]:"4"}},new Map([["Hat","1"]]));
assert.deepEqual(stepsFor(cheaper.preview),[["Hat",3],["Belt",0]]);

const {recordQuote,quoteStatus,quoteLimit}=load("upgradePlan",shelf);
const t0=1700000000000, week=7*86400000;
assert.equal(quoteStatus(small,t0).due,true);
const firstQuote=recordQuote(undefined,small,t0);
assert.equal(quoteStatus(firstQuote,t0+week-1).due,false);
assert.equal(quoteStatus(firstQuote,t0+week).due,true);
assert.equal(quoteStatus({...firstQuote,bought:true},t0+week).due,false);
assert.equal(quoteStatus(firstQuote,t0-1).due,true);
assert.equal(recordQuote(firstQuote,{...firstQuote,priority:"Essential"},t0+week).quotes[0].at,t0);
const confirmedPlan=reviewPrices({items:[firstQuote,paid],budgets:{}},new Map(),new Set(["Boots","Belt"]),t0+week);
assert.equal(confirmedPlan.changes.size,1);
assert.equal(confirmedPlan.changes.get("Belt"),0);
assert.equal(confirmedPlan.preview.items[1],paid);
assert.equal(confirmedPlan.preview.items[0].quotes[0].at,t0+week);
assert.equal(quoteStatus(confirmedPlan.preview.items[0],t0+week).delta,0);
const {buyStatus}=load("upgradePlan",shelf);
const watchItem={...firstQuote,buyAt:"3"};
assert.equal(buyStatus(firstQuote,t0),null);
assert.equal(buyStatus(watchItem,t0).met,true);
assert.equal(buyStatus({...watchItem,bought:true},t0),null);
assert.equal(buyStatus({...watchItem,buyAt:"2.9999"},t0).gap,0.0001);
assert.equal(buyStatus({...watchItem,buyAt:"0"},t0).met,false);
assert.equal(buyStatus(watchItem,t0+week).gap,null);
assert.equal(buyStatus(watchItem,t0-1).met,false);
assert.equal(buyStatus({...small,buyAt:"4"},t0).met,false);
assert.equal(buyStatus({...small,amount:"",buyAt:"4"},t0).met,false);
const buyPlan={items:[watchItem],budgets:{}};
const buyRead=buyAt=>readPlan(JSON.stringify({items:[{...watchItem,buyAt}],budgets:{}})).items[0];
for(const value of ["-1","1.23456","",null,42])assert.equal(buyRead(value).buyAt,undefined);
assert.equal(buyRead("0").buyAt,"0");
const reached=reviewPrices(buyPlan,new Map([["Belt","0"]]),new Set(),t0+week).preview.items[0];
assert.equal(reached.buyAt,"3");
assert.equal(buyStatus({...reached,buyAt:"0"},t0+week).met,true);
const recommend=(items,budget="10",at=t0)=>nextUpgrade({items,budgets:{[ex]:budget}},ex,at);
const fresh=(name,cost)=>recordQuote(undefined,row(name,cost),t0);
const cheap=fresh("Cheap","1");
const low=recordQuote(fresh("Low","9"),row("Low","4"),t0);
const hit={...fresh("Hit","6"),buyAt:"6"};
const over={...cheap,buyAt:"0.5"};
assert.equal(recommend([cheap,low,hit]).reason,"target");
assert.equal(recommend([cheap,low,hit],"5").reason,"low");
assert.equal(recommend([cheap,low,hit,paid],"6").item.name,"Cheap");
assert.equal(recommend([low,{...cheap,priority:"Essential"},hit]).item.name,"Cheap");
assert.equal(recommend([hit,{...over,priority:"Essential"}]).kind,"wait");
assert.equal(recommend([over]).gap,0.5);
assert.equal(recommend([over,low]).item.name,"Low");
assert.equal(recommend([small]).kind,"refresh");
assert.equal(recommend([hit],"10",t0+week).kind,"refresh");
assert.equal(recommend([cheap,{...hit,bought:true}]).item.name,"Cheap");
assert.equal(recommend([cheap,recordQuote(fresh("Flat","2"),row("Flat","2"),t0,true)]).item.name,"Cheap");
assert.equal(recommend([low,hit],"2").remaining,-2);
assert.equal(recommend([cheap,low,{...hit,unit:div}]).item.name,"Low");
assert.equal(recommend([over,hit],"").kind,"budget");
assert.equal(recommend([cheap,low,{...hit,quotes:[{amount:"6",at:t0-week}]}]).item.name,"Low");
const sorted=upgradeQueue({items:[cheap,low,hit],budgets:{[ex]:"8"}},ex,t0);
assert.deepEqual(Array.from(sorted.steps,s=>[s.item.name,s.remaining]),[["Hit",2],["Cheap",1],["Low",-3]]);
const legacyChange=recordQuote(small,{...small,amount:"2.9"},t0);
assert.equal(legacyChange.quotes[1].at,null);
assert.equal(quoteStatus(legacyChange,t0).delta,-0.1);
assert.equal(recordQuote(legacyChange,{...legacyChange,amount:""},t0+1).quotes,undefined);
for(const patch of [{name:"New belt"},{unit:div}]){
  const different=recordQuote(legacyChange,{...legacyChange,...patch},t0+1);
  assert.equal(different.quotes.length,1);
}
let latest=legacyChange;
for(let i=1;i<=9;i++)latest=recordQuote(latest,{...latest,amount:String(i)},t0+i);
assert.equal(latest.quotes.length,quoteLimit);
assert.equal(latest.quotes[0].amount,"9");
assert.equal(quoteStatus(latest,t0+9).delta,1);
const {quoteTrend}=load("upgradePlan",shelf);
assert.equal(quoteTrend(small),null);
assert.equal(quoteTrend(firstQuote).points[0].x,50);
const flat=quoteTrend(confirmedPlan.preview.items[0]);
assert.ok(flat.points.every(p=>p.y===50 && p.lowest));
const legacyTrend=quoteTrend(legacyChange);
assert.equal(legacyTrend.points[0].at,null);
assert.equal(legacyTrend.low,2.9);
assert.equal(legacyTrend.aboveLow,0);
const trend=quoteTrend(latest);
assert.equal(trend.low,4);
assert.equal(trend.high,9);
assert.equal(trend.aboveLow,5);
assert.equal(trend.points[0].x,0);
assert.equal(trend.points[0].y,100);
assert.equal(trend.points.at(-1).x,100);
assert.equal(trend.points.at(-1).y,0);
assert.equal(latest.quotes[0].amount,"9");
const zero=recordQuote(legacyChange,{...legacyChange,amount:"0"},t0+1);
assert.equal(quoteTrend(recordQuote(zero,{...zero,amount:"0.0001"},t0+2)).aboveLow,0.0001);
const oldWithQuotes=readPlan(JSON.stringify({items:[legacyChange],budgets:{}}));
assert.equal(oldWithQuotes.items[0].quotes[1].at,null);
const restoreQuotes=quotes=>readPlan(JSON.stringify({items:[{...latest,quotes}],budgets:{}}));
assert.equal(restoreQuotes(latest.quotes).items[0].quotes.length,quoteLimit);
for(const quotes of [[],null,[...latest.quotes,...latest.quotes],[{amount:"9",at:null}],[{amount:"9",at:-1}],[{amount:"3",at:t0}],[{amount:"",at:t0}]])assert.throws(()=>restoreQuotes(quotes));
console.log("Quote review reminders, confirmations, legacy prices and history limits passed");

const {dueQuotes}=load("upgradePlan",shelf);
const duePlan={items:[firstQuote,paid,row("Hat",""),row("Ring","1",div)],budgets:{[ex]:"10"}};
assert.deepEqual([...dueQuotes(duePlan,t0+week-1)],["Hat","Ring"]);
assert.deepEqual([...dueQuotes(duePlan,t0+week)],["Belt","Hat","Ring"]);
const refreshed=reviewPrices(duePlan,new Map([["Hat","2"]]),new Set(["Ring"]),t0+week-1).preview;
assert.equal(dueQuotes(refreshed,t0+week-1).size,0);
assert.equal(upgradeQueue(refreshed,ex).steps.at(-1).remaining,2);
assert.deepEqual([...dueQuotes(refreshed,t0+week)],["Belt"]);

// 本轮复查分开计算首报、可比项与已购记录，按通货分别汇总。
const batch={items:[row("A","6"),row("B","3"),row("C","0"),row("D",""),paid,
  row("E","0.1",div),row("F","0.2",div),row("G","",chaos),row("Untouched","99")],budgets:{}};
const drafts=new Map([["A","2"],["B","4"],["D","7"],["Boots","40"],["E","0.2"],["F","0.3"],["G","0"]]);
const batchResult=reviewPrices(batch,drafts,new Set(["C"]));
assert.deepEqual(JSON.parse(JSON.stringify(batchResult.impacts)),[
  {unit:ex,before:9,after:6,delta:-3,lower:1,higher:1,same:1,added:1,newCost:7},
  {unit:div,before:0.3,after:0.5,delta:0.2,lower:0,higher:2,same:0,added:0,newCost:0},
  {unit:chaos,before:0,after:0,delta:0,lower:0,higher:0,same:0,added:1,newCost:0}
]);
assert.equal(reviewPrices(batch,new Map()).impacts.length,0);
assert.equal(reviewPrices(batch,new Map([...drafts,["A","-1"]])).impacts.length,0);
assert.equal(reviewPrices(batch,new Map([["A","5.9999"],["B","3.0001"]])).impacts[0].delta,0);
assert.equal(reviewPrices(batch,new Map([["A","5.9999"]])).impacts[0].delta,-0.0001);
assert.equal(reviewPrices(batch,new Map(),new Set(["C"])).impacts[0].same,1);
assert.equal(totals(batchResult.preview,ex).planned,112);
assert.equal(totals(batchResult.preview,ex).spent,3);
console.log("Review totals by currency, first quotes, unchanged prices and precision passed");

const assertStoredEqual=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)));
const {reviewedCount}=load("upgradePlan",shelf);
const priorReview=batchResult.preview.lastReview;
assert.equal(reviewedCount(priorReview),7);
assert.equal(JSON.stringify(priorReview).includes("Boots"),false);
assert.equal(readPlan(JSON.stringify(batch)).lastReview,undefined);
const restoredBatch=readPlan(JSON.stringify(batchResult.preview));
assertStoredEqual(restoredBatch.lastReview,priorReview);
assert.equal(reviewPrices(restoredBatch,new Map()).preview.lastReview,restoredBatch.lastReview);
const refreshedBatch=reviewPrices(restoredBatch,new Map([["A","0.5"]]),new Set(),t0);
assert.equal(reviewedCount(refreshedBatch.preview.lastReview),1);
assert.equal(refreshedBatch.preview.lastReview.at,t0);
assert.equal(refreshedBatch.preview.lastReview.impacts[0].delta,-1.5);
assertStoredEqual(restoredBatch.lastReview,priorReview);
const emptyAfterRemoval=readPlan(JSON.stringify({...restoredBatch,items:[]}));
assertStoredEqual(emptyAfterRemoval.lastReview,priorReview);
const corrupted=[null,{}, {at:-1,impacts:priorReview.impacts},{at:t0,impacts:[]},
  {at:t0,impacts:[priorReview.impacts[0],priorReview.impacts[0]]},
  ...[{unit:"other"},{added:51},{same:-1},{before:0.00001},{after:"7"},{newCost:-1}].map(change=>({at:t0,impacts:[{...priorReview.impacts[0],...change}]}))];
for(const lastReview of corrupted){
  const recovered=readPlan(JSON.stringify({...restoredBatch,lastReview}));
  assert.equal(recovered.lastReview,undefined);
  assertStoredEqual(recovered.items,restoredBatch.items);
}
store.clear();
const savedBatch=savePlan(storage,empty,restoredBatch);
assertStoredEqual(savedBatch.lastReview,priorReview);
const clearedBatch=savePlan(storage,savedBatch,{...savedBatch,lastReview:undefined});
assert.equal(clearedBatch.lastReview,undefined);
assertStoredEqual(clearedBatch.items,savedBatch.items);
console.log("Last review restoration, replacement, corruption isolation and clearing passed");

const {purchaseStats,itemCost}=load("upgradePlan",shelf);
const boughtLow={...low,bought:true};
const editPaid=(item,amount)=>recordQuote(item,{...item,amount},t0+1);
const discounted=editPaid(boughtLow,"3.0001");
assert.equal(discounted.amount,"4");
assert.equal(itemCost(discounted),"3.0001");
assert.deepEqual(discounted.quotes,low.quotes);
const extra=editPaid({...cheap,bought:true},"2");
const noCost=editPaid({...hit,bought:true},"");
const otherUnit=editPaid({...firstQuote,bought:true,unit:div},"0");
const paidPlan={items:[discounted,extra,noCost,paid,otherUnit,fresh("Next","2")],budgets:{[ex]:"10"}};
const results=purchaseStats(readPlan(JSON.stringify(paidPlan)));
assert.equal(results.length,2);
assert.equal(results[0].count,4);
assert.equal(results[0].missing,1);
assert.equal(results[0].spent,8.0001);
assert.equal(results[0].net,4.9999);
assert.equal(results[0].comparisons.length,2);
assert.equal(results[1].net,3);
assert.equal(results[1].spent,0);
assert.equal(totals(paidPlan,ex).spent,8.0001);
assert.equal(nextUpgrade(paidPlan,ex,t0).kind,"receipt");
const complete={...paidPlan,items:paidPlan.items.filter(i=>i!==noCost)};
assert.equal(nextUpgrade(complete,ex,t0).remaining,-0.0001);
const undone=readPlan(JSON.stringify({items:[{...discounted,bought:false}],budgets:{}}));
assert.equal(undone.items[0].paid,undefined);
assert.equal(itemCost(undone.items[0]),"4");
assert.equal(purchaseStats(undone).length,0);
assert.equal(purchaseStats({items:[{...latest,bought:true}],budgets:{}})[0].net,-5);
assert.equal(purchaseStats({items:[{...firstQuote,bought:true}],budgets:{}})[0].comparisons.length,0);
assert.equal(editPaid({...discounted,paid:"2"},"4").quotes.length,2);
console.log("Purchase costs, retained quotes, missing receipts, net savings and undo passed");

const sample={items:[row("Paid","",ex,true),row("Free","0"),row("Ring",""),row("Boots","2",div)],budgets:{}};
const names=view=>shoppingRows(sample,view).map(i=>i.name).join(",");
assert.equal(names("Unpriced"),"Ring");
assert.equal(names("Pending"),"Free,Ring,Boots");
assert.equal(names("Bought"),"Paid");
sample.items[2].bought=true;
assert.equal(names("Unpriced"),"");
assert.equal(names("Bought"),"Paid,Ring");
assert.equal(names("All"),"Paid,Free,Ring,Boots");

// 新加入清单的武器按原始报价时间计算七日复查，空价、旧版存档不补造日期。
{
  const {weaponTarget,quoteStatus}=load("upgradePlan",shelf);
  const week=7*86400000,at=1720000000000;
  const item=weaponTarget("Bow",shelf.enteredPrice(ex,"0",at),at+week);
  const restoredItem=readPlan(JSON.stringify({items:[item],budgets:{}})).items[0];
  assert.equal(restoredItem.quotes[0].at,at);
  assert.equal(quoteStatus(restoredItem,at+week-1).due,false);
  assert.equal(quoteStatus(restoredItem,at+week).due,true);
  for(const price of [{amount:"12",unit:ex},{amount:"12",unit:ex,quotedAt:at+1},{amount:"",unit:ex,quotedAt:at}]){
    assert.equal(weaponTarget("Bow",price,at).quotes,undefined);
  }
}

// 每个历史点都以该点为基准，与最新报价比较。零报价没有百分比基数。
{
  const samples=["12.5","0","10","7.5"].map((amount,i)=>({amount,at:t0+i})).reverse();
  const item={...firstQuote,amount:"7.5",quotes:samples};
  const {points}=quoteTrend(item);
  assert.equal(points[0].change,-5);
  assert.equal(points[0].percent,-40);
  assert.equal(points[1].change,7.5);
  assert.equal(points[1].percent,null);
  assert.equal(points[2].percent,-25);
  assert.equal(points[3].change,0);
  assert.equal(trend.points[0].percent,125);
  assert.equal(quoteTrend(zero).points[0].percent,-100);
  assert.equal(flat.points[0].change,0);
  assert.equal(legacyTrend.points[0].at,null);
  assert.equal(item.quotes[0].amount,"7.5");
}

// 降价按最后两次同通货报价判定。已购、缺价、同价确认或更换通货均不列入。
{
  const base=recordQuote(undefined,row("Crossbow","12.5"),t0);
  const drop=recordQuote(base,{...base,amount:"10"},t0+1);
  const drops=item=>shoppingRows({items:[item],budgets:{}},"Price drops").length;
  assert.equal(drops(base),0);
  assert.equal(drops(drop),1);
  assert.equal(drops({...drop,bought:true}),0);
  assert.equal(drops(recordQuote(drop,{...drop,amount:"11"},t0+2)),0);
  assert.equal(drops(recordQuote(drop,drop,t0+2,true)),0);
  assert.equal(drops(recordQuote(drop,{...drop,amount:""},t0+2)),0);
  assert.equal(drops(recordQuote(drop,{...drop,amount:"1",unit:div},t0+2)),0);
  assert.equal(drops(recordQuote(drop,{...drop,amount:"9.9999"},t0+2)),1);
  assert.equal(drops(recordQuote(drop,{...drop,amount:"0"},t0+2)),1);
  assert.equal(quoteStatus(drop,t0+week+1).due,true);
  assert.equal(drops(drop),1);
  const plan={items:[drop,row("Boots","8")],budgets:{[ex]:"20"}};
  const restored=readPlan(JSON.stringify(plan));
  assert.equal(shoppingRows(restored,"Price drops")[0].name,"Crossbow");
  assert.equal(totals(restored,ex).planned,18);
}

// 目标价按每件装备独立判断，预算不足不影响筛选，七天整即过期。
{
  const matched=(item,now=t0)=>shoppingRows({items:[item],budgets:{[ex]:"0"}},"Target met",now).length;
  assert.equal(matched(watchItem),1);
  assert.equal(matched({...watchItem,buyAt:"3.0001"}),1);
  assert.equal(matched({...watchItem,buyAt:"2.9999"}),0);
  assert.equal(matched(watchItem,t0+week-1),1);
  assert.equal(matched(watchItem,t0+week),0);
  assert.equal(matched(watchItem,t0-1),0);
  assert.equal(matched({...watchItem,bought:true}),0);
  assert.equal(matched(firstQuote),0);
  assert.equal(matched({...watchItem,quotes:undefined}),0);
  assert.equal(matched({...watchItem,amount:"",quotes:undefined}),0);
  const free=recordQuote(watchItem,{...watchItem,amount:"0",buyAt:"0"},t0+1);
  assert.equal(matched(free,t0+1),1);
  const saved=readPlan(JSON.stringify({items:[free],budgets:{}}));
  assert.equal(shoppingRows(saved,"Target met",t0+1).length,1);
  assert.equal(shoppingRows(saved,"Price drops",t0+week+1).length,1);
  assert.equal(shoppingRows(saved,"Target met",t0+week+1).length,0);
}

{
  const fits=(budget,items=[],now=t0)=>shoppingRows({items:[watchItem,...items],budgets:{[ex]:budget}},"Affordable",now).length;
  assert.equal(fits("3.1",[{...paid,paid:"0.1"}]),1);
  assert.equal(fits("3.0999",[{...paid,paid:"0.1"}]),0);
  assert.equal(fits("3",[row("X","",div,true)]),1);
  assert.equal(fits("3",[row("X","",ex,true)]),0);
  assert.equal(fits(undefined),0);
  assert.equal(fits("3",[],t0+week),0);
  assert.equal(fits("3",[{...watchItem,name:"Y"}]),2);
}
