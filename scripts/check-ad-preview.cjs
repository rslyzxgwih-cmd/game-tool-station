// 在本地模拟两种尺寸和正式站访问，避免触发广告网络。
const assert=require("node:assert/strict"),fs=require("node:fs"),ts=require("typescript"),vm=require("node:vm");
const code=ts.transpileModule(fs.readFileSync("src/components/GuideAdPreview.tsx","utf8"),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}
}).outputText;
const jsx=(type,props)=>({type,props});
function mount(hostname,hash){
  const state=[],location={hostname,hash};
  let idx=0,update;
  const hooks={
    useEffect:run=>run(),
    useState(initial){const i=idx++;return [state[i]??initial,v=>state[i]=v]}
  };
  const ctx={exports:{},location,window:{addEventListener(type,fn){assert.equal(type,"hashchange");update=fn}},
    require(name){assert(["react","react/jsx-runtime"].includes(name));return name==="react"?hooks:{jsx,jsxs:jsx}}};
  vm.runInNewContext(code,ctx);
  const draw=()=>{idx=0;return ctx.exports.GuideAdPreview()};
  draw();
  return {draw,hide(){location.hash="";update()}};
}
assert.equal(mount("poe2startertools.com","#ad-preview").draw(),null);
assert.equal(mount("localhost","").draw(),null);
const preview=mount("127.0.0.1","#ad-preview");
for(const i of [0,1,0]){
  preview.draw().props.children[0].props.children[i].props.onClick();
  const view=preview.draw();
  assert.match(view.props.children[2].props.className,i?/300px/:/728px/);
  assert(!JSON.stringify(view).includes("https:"));
}
preview.hide();
assert.equal(preview.draw(),null);
console.log("Local banner and rectangle preview, switching and production isolation passed");
