import type { MetadataRoute } from "next";
import { builds, skills } from "@/lib/content";
import { absoluteUrl } from "@/lib/seo";

// 只记录可确认的内容修改日期，缺少记录时省略，避免每次构建刷新全站日期。
const updated: Record<string, string> = {
  "/skills/galvanic-rounds": "2026-12-19",
  "/skills/ice-shot": "2026-12-19",
  "/skills/voltaic-grenade": "2026-12-19",
  "/skills/spear-throw": "2026-12-19",
  "/skills/skeletal-warrior": "2026-12-20",
  "/skills/bonestorm": "2026-12-20",
  "/skills/perfect-strike": "2026-12-19",
  "/skills/toxic-growth": "2026-12-19",
  "/skills/stormcaller-arrow": "2026-12-19",
  "/skills/ice-nova": "2026-12-19",
  "/about": "2026-12-19",
  "/privacy": "2026-12-21",
  "/tools/weapon-dps": "2026-12-20",
  "/tools/support-gems": "2026-12-20",
  "": "2026-12-20",
  "/contact": "2026-12-19",
  "/builds": "2026-12-19",
  "/skills": "2026-12-20",
  "/skills/rain-of-arrows": "2026-12-20",
  "/builds/poe2-ranger-rain-of-arrows-build": "2026-12-19",
  "/skills/rapid-shot": "2026-12-20",
  "/builds/poe2-mercenary-rapid-shot-build": "2026-12-19",
  "/tools/exitlag": "2026-12-20",
  "/class-picker": "2026-08-11",
};

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "",
    "/about",
    "/privacy",
    "/contact",
    "/builds",
    "/builds/beginner",
    "/builds/easy",
    "/builds/monk",
    "/builds/monk-crossbow-build",
    "/builds/mercenary",
    "/builds/falling-thunder",
    "/builds/warrior",
    "/builds/warrior/leveling",
    "/builds/witch",
    "/builds/witch/minion",
    "/builds/ranger",
    "/guides/mercenary",
    "/guides/mercenary/crossbow",
    "/skills",
    "/skills/killing-palm/builds",
    "/skills/flame-wall/builds",
    "/skills/time-of-need/builds",
    "/class-picker",
    "/tools/exitlag",
    "/tools/support-gems",
    "/tools/weapon-dps",
  ].map((route) => ({
    url: absoluteUrl(route || "/"),
    lastModified: updated[route],
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1 : 0.8,
  }));

  const buildRoutes = builds.map((build) => ({
    url: absoluteUrl(`/builds/${build.slug}`),
    lastModified: build.fieldGuide ? "2026-12-19" : updated[`/builds/${build.slug}`],
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const skillRoutes = skills.map((skill) => ({
    url: absoluteUrl(`/skills/${skill.slug}`),
    lastModified: skill.gem ? "2026-12-19" : updated[`/skills/${skill.slug}`],
    changeFrequency: "weekly" as const,
    priority: 0.65,
  }));

  return [...staticRoutes, ...buildRoutes, ...skillRoutes];
}
