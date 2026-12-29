const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const script=fs.readFileSync("ops/revenue.html","utf8").split("<script>")[1].split("</script>")[0];
const {importWeeks,keys,legacyKeys}=vm.runInNewContext(script.split("const el=id=>")[0]+
 'const el=()=>({options:[{value:"SGD"},{value:"USD"}]});'+
 script.slice(script.indexOf("function validate"),script.indexOf("let raw=null"))+
 ';({importWeeks,keys,legacyKeys})');
const csv=(fields,rows)=>"\uFEFFweek,currency,"+fields.join(",")+"\r\n"+rows.map(row=>[row.week,row.currency,...fields.map(k=>row[k]??"")].join(",")).join("\r\n");
const one={week:"2026-12-14",currency:"SGD",paid:0,commission:1.2,estimated:2.57,adviews:1300};
const prior=importWeeks(csv(keys.slice(0,keys.indexOf('active_users')),[{...one,ad_impressions:12}]),[]).additions[0];
assert.equal(prior.active_users,null);
assert.equal(prior.ad_impressions,12);
assert.equal(importWeeks(csv(keys,[{...one,active_users:124}]),[]).additions[0].active_users,124);
const two={...one,currency:"USD",paid:3};
const restored=importWeeks(csv(legacyKeys,[one]),[]).additions[0];
assert.equal(restored.estimated,null);
assert.equal(restored.paid,0);
const result=importWeeks(csv(keys,[one,two]),[restored]);
assert.equal(result.conflicts,1);
assert.equal(result.additions.length,1);
assert.equal(result.additions[0].estimated,2.57);
for(const patch of [{},{currency:"??"},{week:"2026-12-15"},{paid:"=2+1",currency:"USD"},{estimated:"1.222",currency:"USD"},{week:"2026-02-30"}])
 assert.throws(()=>importWeeks(csv(keys,[one,{...one,...patch}]),[]));
assert.throws(()=>importWeeks("x,y\n1,2",[]));
const pages=fs.readFileSync(".next/server/app/sitemap.xml.body","utf8").matchAll(/<loc>https:\/\/poe2startertools.com\/(.*?)<\/loc>/g);
let count=0;
for(const [,path] of pages){
 const html=fs.readFileSync(".next/server/app/"+(path||"index")+".html","utf8");
 assert(!/adsbygoogle|Local layout preview|pagead2\.googlesyndication\.com/.test(html),path);
 count++;
}
assert(count>0);
console.log("CSV restoration, currency isolation, conflict handling and ad-free HTML passed",count);

const beforePicks=keys.slice(0,keys.indexOf("upgrade_target_add"));
const oldReport=importWeeks(csv(beforePicks,[one]),[]).additions[0];
assert.equal(oldReport.estimated,2.57);
assert.equal(oldReport.pick_users,null);
const newReport=importWeeks(csv(keys,[{...one,upgrade_suggest:10,pick_users:7,partner_users:1}]),[]).additions[0];
assert.equal(newReport.pick_users,7);
assert.equal(newReport.partner_users,1);
assert.equal(newReport.upgrade_suggest,10);
assert.equal(importWeeks(csv(keys.slice(0,keys.indexOf("gear_value_open")),[one]),[]).additions[0].gear_value_open,null);
assert.equal(importWeeks(csv(keys.slice(0,keys.indexOf("gear_rank_open")),[one]),[]).additions[0].gear_rank_open,null);
assert.equal(importWeeks(csv(keys.slice(0,keys.indexOf("gear_plan_save")),[one]),[]).additions[0].gear_plan_save,null);
assert.equal(importWeeks(csv(keys.slice(0,keys.indexOf("gear_prices_open")),[one]),[]).additions[0].gear_prices_open,null);
assert.equal(importWeeks(csv(keys.slice(0,keys.indexOf("gear_price_target_save")),[one]),[]).additions[0].gear_price_target_save,null);
assert.equal(importWeeks(csv(keys.slice(0,keys.indexOf("character_dashboard_open")),[one]),[]).additions[0].character_dashboard_open,null);
assert.equal(importWeeks(csv(keys.slice(0,keys.indexOf("home_character_resume")),[one]),[]).additions[0].home_character_resume,null);

const homeWeek=importWeeks(csv(keys.slice(0,keys.indexOf("search_clicks")),[{...one,home_character_resume:2}]),[]).additions[0];
assert.equal(homeWeek.home_character_resume,2);
assert.equal(homeWeek.search_clicks,null);
const growthWeek=importWeeks(csv(keys,[{...one,search_clicks:7,guide_tool_click:0}]),[]).additions[0];
assert.equal(growthWeek.guide_tool_click,0);
assert.equal(growthWeek.search_clicks,7);

const trafficWeek=importWeeks(csv(keys.slice(0,keys.indexOf("upgrade_quotes_open")),[{...one,guide_tool_click:1}]),[]).additions[0];
assert.equal(trafficWeek.guide_tool_click,1);
assert.equal(trafficWeek.upgrade_quotes_apply,null);
assert.equal(importWeeks(csv(keys,[{...one,upgrade_quotes_apply:2}]),[]).additions[0].upgrade_quotes_apply,2);

const priorQuoteWeek=importWeeks(csv(keys.slice(0,keys.indexOf("upgrade_review_reopen")),[{...one,upgrade_quotes_apply:2}]),[]).additions[0];
assert.equal(priorQuoteWeek.upgrade_quotes_apply,2);
assert.equal(priorQuoteWeek.upgrade_review_reopen,null);
assert.equal(importWeeks(csv(keys,[{...one,upgrade_review_reopen:3}]),[]).additions[0].upgrade_review_reopen,3);

const beforeGuide=keys.slice(0,keys.indexOf("guide_weapon_arrive"));
assert.equal(importWeeks(csv(beforeGuide,[one]),[]).additions[0].guide_weapon_arrive,null);
assert.equal(importWeeks(csv(keys,[{...one,guide_weapon_arrive:3,guide_weapon_compare:0}]),[]).additions[0].guide_weapon_compare,0);
const beforeSkills=keys.slice(0,keys.indexOf("guide_skill_arrive"));
assert.equal(importWeeks(csv(beforeSkills,[one]),[]).additions[0].guide_skill_arrive,null);
assert.equal(importWeeks(csv(keys,[{...one,guide_skill_arrive:4,guide_skill_use:2}]),[]).additions[0].guide_skill_use,2);
const beforeRoute=keys.slice(0,keys.indexOf("lag_baseline_ready"));
assert.equal(importWeeks(csv(beforeRoute,[one]),[]).additions[0].lag_baseline_ready,null);
assert.equal(importWeeks(csv(keys,[{...one,lag_baseline_ready:4,lag_comparison_saved:0}]),[]).additions[0].lag_comparison_saved,0);
const preWeapon=keys.slice(0,keys.indexOf("weapon_comparison_save"));
assert.equal(importWeeks(csv(preWeapon,[one]),[]).additions[0].weapon_day7_users,null);
const retained={...one,weapon_prior_users:5,weapon_day7_users:0,weapon_comparison_restore:3,weapon_restore_users:2};
assert.equal(importWeeks(csv(keys,[retained]),[]).additions[0].weapon_day7_users,0);
for(const patch of [{weapon_day7_users:3},{weapon_restore_users:4},{weapon_comparison_save:1,weapon_save_users:2},{weapon_prior_users:1,weapon_day7_users:2}])
 assert.throws(()=>importWeeks(csv(keys,[{...retained,...patch}]),[]));

const direct=importWeeks(csv(keys,[{...one,direct_paid:3.25,partner_paid:4.1,ad_paid:2.25,ad_clicks:3}]),[]).additions[0];
assert.equal(direct.direct_paid,3.25);
assert.equal(direct.partner_paid,4.1);
assert.equal(direct.ad_paid,2.25);
assert.equal(direct.ad_clicks,3);
assert.equal(direct.sponsor_click,null);
assert.equal(direct.paid,0);

const preBanner=importWeeks(csv(keys.slice(0,keys.indexOf("guide_banner_page")),[{...one,active_users:5}]),[]).additions[0];
assert.equal(preBanner.active_users,5);assert.equal(preBanner.guide_banner_page,null);
