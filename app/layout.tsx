import type { Metadata } from "next";
import Link from "next/link";
import { StatisticsChoice } from "@/components/StatisticsChoice";
import { SiteHeader } from "@/components/SiteHeader";
import { siteConfig } from "@/lib/seo";
import "./globals.css";

// 仅在配置了真实发布商编号后输出站点验证标记，不启用广告。
const publisher=process.env.ADSENSE_PUBLISHER_ID?.trim();
export const metadata: Metadata = {
  ...(publisher && /^ca-pub-\d{16}$/.test(publisher) ? {other:{"google-adsense-account":publisher}} : {}),
  metadataBase: new URL(siteConfig.url),
  title: {
    default: "POE2 Starter Tools",
    template: "%s | POE2 Starter Tools",
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
    siteName: siteConfig.name,
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    google: "_XLhuSN9E37enthAWvtScmBZDohJ0lHJyixyPxQSvag",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        {children}
        <footer className="border-t border-white/10 bg-zinc-950 text-sm text-zinc-300">
          <nav aria-label="Site information" className="mx-auto flex max-w-6xl flex-wrap items-center gap-5 px-5 py-8">
            <span className="mr-auto">POE2 Starter Tools · Independent fan guides</span>
            <Link href="/about">About</Link>
            <Link href="/contact#partnerships" prefetch={false}>Advertise</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/privacy">Privacy</Link>
            <StatisticsChoice measurementId={siteConfig.googleAnalyticsId} />
          </nav>
        </footer>
      </body>
    </html>
  );
}
