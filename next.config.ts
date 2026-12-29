import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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

export default nextConfig;
