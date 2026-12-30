import type { NextConfig } from "next";
import {copyFileSync,mkdirSync} from "node:fs";

// OCR 资源随站点发布，只有选择截图后才由浏览器加载。
function prepareOcr(){
  mkdirSync("public/rare-ocr",{recursive:true});
  for(const [from,to] of [
    ["tesseract.js/dist/worker.min.js","worker.min.js"],
    ["tesseract.js-core/tesseract-core-lstm.wasm.js","core.wasm.js"],
    ["@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz","eng.traineddata.gz"],
    ["tesseract.js/LICENSE.md","LICENSE.txt"],
    ["tesseract.js-core/LICENSE","CORE-LICENSE.txt"]
  ])copyFileSync("node_modules/"+from,"public/rare-ocr/"+to);
}

const nextConfig: NextConfig = {
  serverExternalPackages:["@libsql/client","libsql"],
  reactStrictMode: true,
  // 仅在 Vercel 生产构建中默认使用本站公开编号，显式空值可关闭验证。
  env: {
    ADSTERRA_BANNER_MODE: process.env.ADSTERRA_BANNER_MODE ??
      (process.env.VERCEL_ENV === "production" ? "live" : "off"),
    ADSENSE_PUBLISHER_ID: process.env.ADSENSE_PUBLISHER_ID ??
      (process.env.VERCEL_ENV === "production" ? "pub-8564017651276201" : ""),
  },
  async redirects() {
    return [
      {
        source: "/skills/galvanic-shards",
        destination: "/skills/galvanic-rounds",
        permanent: true,
      },
      {
        source: "/builds/poe2-ranger-lightning-bow-build-3",
        destination: "/builds/poe2-ranger-lightning-arrow-starter-build",
        permanent: true,
      },
      {
        source: "/builds/poe2-huntress-spear-leveling-build-2",
        destination: "/builds/poe2-huntress-spear-leveling-build",
        permanent: true,
      },
      {
        source: "/builds/ranger-2",
        destination: "/builds/ranger",
        permanent: true,
      },
      {
        source: "/skills/explosive-shot-2",
        destination: "/skills/explosive-shot",
        permanent: true,
      },
      {
        source: "/builds/crossbow-monk",
        destination: "/builds/monk-crossbow-build",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.poe2startertools.com",
          },
        ],
        destination: "https://poe2startertools.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default function config(phase:string){
  if(phase==="phase-production-build"||phase==="phase-development-server")prepareOcr();
  return nextConfig;
}
