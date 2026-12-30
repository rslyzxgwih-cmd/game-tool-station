// 手动运行。仅创建沙盒待批准订单，不批准、不扣款，不记录订单号和凭据。
const ts = require("typescript");
const fs = require("node:fs");
const { randomUUID } = require("node:crypto");
if (process.env.VERCEL || process.env.CI || process.env.NODE_ENV === "production" ||
    !process.env.PAYPAL_SANDBOX_CLIENT_ID || !process.env.PAYPAL_SANDBOX_SECRET) {
  throw Error("仅限已配置沙盒凭据的本机开发环境");
}
require.extensions[".ts"] = (m, file) => m._compile(ts.transpileModule(fs.readFileSync(file, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
}).outputText, file);
const send = global.fetch;
const paths = ["/v1/oauth2/token", "/v2/checkout/orders"];
let step = 0;
global.fetch = async (url, init) => {
  if (step >= paths.length || url !== "https://api-m.sandbox.paypal.com" + paths[step] || init.method !== "POST") throw Error();
  const response = await send(url, { ...init, redirect: "error" });
  console.log(paths[step++], response.status);
  return response;
};
require("../src/lib/accountProviders.ts").newOrder("http://localhost:3000", randomUUID())
  .then(({url, ref}) => {
    const target = new URL(url);
    if (step !== 2 || target.origin !== "https://www.sandbox.paypal.com" || target.searchParams.get("token") !== ref) throw Error();
    console.log("沙盒订单与批准链接匹配，未执行扣款");
  }).catch(error => {
    console.error("沙盒验证失败", step, error.cause?.code || error.name);
    process.exitCode = 1;
  });
