import Link from "next/link";
import { InfoPage } from "@/components/InfoPage";

export const metadata = {
  title: "Contact and corrections",
  description: "Report a broken skill link, a changed mechanic or a privacy issue to POE2 Starter Tools.",
  alternates: { canonical: "/contact" },
};

export default function Page() {
  return <InfoPage title="Contact and corrections">
    <p>Use the <a href="https://github.com/rslyzxgwih-cmd/game-tool-station/issues">public GitHub issue tracker</a> to check existing reports or open a new one. A GitHub account is required to post.</p>
    <h2>Report a guide issue</h2>
    <p>Include the page URL, your game version, the skill name and the exact line that needs attention. For a broken link, include the destination you expected.</p>
    <h2 id="partnerships">Advertise with us</h2>
    <p>We welcome relevant gaming partners for clearly labeled guide placements billed by click, by thousand impressions or by approved referrals. Sponsorship does not influence our build recommendations.</p>
    <p><a href="https://github.com/rslyzxgwih-cmd/game-tool-station/issues/new?title=Partnership%20inquiry">Start a public partnership inquiry</a> with your company name, public website and preferred model. Keep rates, personal details and tracking credentials private.</p>
    <h2>Privacy questions</h2>
    <p>GitHub issues are public. Keep questions general and never post an email address, account identifier, transaction record or private screenshot. For analytics controls, see our <Link href="/privacy">privacy notice</Link> and Cookie settings in the footer.</p>
  </InfoPage>;
}
