import { GuideData } from "@/components/GuideData";
import { getBuildBySlug } from "@/lib/content";

export default async function GuideLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getBuildBySlug(slug);
  if (!guide) return children;
  return <GuideData group="builds" slug={slug} title={guide.title}>{children}</GuideData>;
}
