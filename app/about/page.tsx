import Link from "next/link";
import { InfoPage } from "@/components/InfoPage";

export const metadata = {
  title: "About POE2 Starter Tools",
  description: "How this independent Path of Exile 2 guide site selects skills, reviews mechanics and handles referrals.",
  alternates: { canonical: "/about" },
};

export default function Page() {
  return <InfoPage title="About POE2 Starter Tools">
    <p>POE2 Starter Tools is an independent fan site for Path of Exile 2 players choosing a first character or fixing a build. We are not affiliated with Grinding Gear Games.</p>
    <h2>How to read a guide</h2>
    <p>Start with the skill you enjoy. Compare its weapon requirements, the way it handles groups and how long it leaves you exposed against a boss. Our suggested rotations and upgrade priorities are starting points, not guaranteed damage benchmarks.</p>
    <p>Game patches can change gem requirements. Check the live tooltip against the <a href="https://poe2db.tw/us/Skill_Gems">PoE2DB gem catalogue</a>. If a page disagrees with your game, <Link href="/contact">report the mismatch</Link> with the patch number.</p>
    <h2>Referral links</h2>
    <p>We may receive a reward when you sign up through the ExitLag link in our <Link href="/tools/exitlag" data-placement="about">latency guide</Link>. No purchase is required to use this site.</p>
  </InfoPage>;
}
