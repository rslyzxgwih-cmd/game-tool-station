const assert=require("node:assert/strict"),fs=require("node:fs"),ts=require("typescript"),vm=require("node:vm");
const ctx={exports:{},Response};
vm.runInNewContext(ts.transpileModule(fs.readFileSync("src/lib/adsense.ts","utf8"),{
 compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText,ctx);
const {publisherId,adsResponse}=ctx.exports;
(async()=>{
 for(const invalid of [undefined,"","pub-1234","ca-pub-1234567890123456\nextra","pub-12345678901234567"]){
   assert.equal(publisherId(invalid),null);
   assert.equal(adsResponse(invalid).status,404);
 }
 for(const id of ["pub-1234567890123456"," ca-pub-1234567890123456 "]){
   const r=adsResponse(id);
   assert.equal(r.status,200);
   assert.equal(await r.text(),"google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n");
 }
 console.log("Publisher verification and ads.txt checks passed");
})().catch(e=>{console.error(e);process.exitCode=1});
