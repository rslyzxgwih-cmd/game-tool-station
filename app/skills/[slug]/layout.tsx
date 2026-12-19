import { GuideData } from "@/components/GuideData";
import { getSkillBySlug } from "@/lib/content";

export default async function GuideLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getSkillBySlug(slug);
  if (!guide) return children;
  return <GuideData group="skills" slug={slug} title={guide.name}>{children}</GuideData>;
}
