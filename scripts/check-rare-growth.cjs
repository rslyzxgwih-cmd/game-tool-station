const fs=require("node:fs"),assert=require("node:assert/strict"),ts=require("typescript");
require.extensions[".ts"]=(m,file)=>m._compile(ts.transpileModule(fs.readFileSync(file,"utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}
}).outputText,file);
const {skills,builds}=require("../src/lib/content.ts");
const count={};
for(const [group,list] of [["skills",skills],["builds",builds]]){
  for(const {slug} of list){
    const html=fs.readFileSync(".next/server/app/"+group+"/"+slug+".html","utf8").split("<script").map((s,i)=>i?s.slice(s.indexOf("</script>")+9):s).join("");
    const links=html.match(/<a\b[^>]*data-guide-tool="rare"[^>]*>/g)||[];
    assert.equal(links.length,1,slug);
    const profile=/href="\/tools\/rare-gear#check-(crossbow|bow|melee|shield|gear|caster)"/.exec(links[0])?.[1];
    assert(profile,slug);
    if(slug.includes("rapid-shot"))assert.equal(profile,"crossbow");
    if(slug.includes("shield-wall"))assert.equal(profile,"shield");
    if(slug.includes("rain-of-arrows"))assert.equal(profile,"bow");
    count[profile]=(count[profile]||0)+1;
  }
}
console.log(skills.length,"skills",builds.length,"builds",count);
