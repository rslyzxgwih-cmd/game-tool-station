import Link from "next/link";
import { InfoPage } from "@/components/InfoPage";

export const metadata = {
  title: "Privacy and cookies",
  description: "Learn how optional Google Analytics, referral links and site preferences work on POE2 Starter Tools.",
  alternates: { canonical: "/privacy" },
};

export default function Page() {
  return <InfoPage title="Privacy and cookies">
    <p>Updated 29 December 2026 · Applies to poe2startertools.com.</p>
    <h2>Site delivery</h2>
    <p>Our hosting provider, Vercel, processes network information such as your IP address, browser and requested URL to deliver and protect the site. See the <a href="https://vercel.com/legal/privacy-policy">Vercel privacy policy</a>.</p>
    <h2>Saved route comparisons</h2>
    <p>Save first run stores one ping reading, spike count and timestamp under poe2-route-baseline-v1 until you replace or delete it. Clearing the form does not delete this saved run. When you select Save comparison, this browser stores the latest 10 sets of ping and spike readings with their save times under poe2-route-runs-v1. Delete individual entries on the lag check page or clear site data. We do not send these readings to analytics or ExitLag.</p>
    <h2>Characters and saved skills</h2>
    <p>Gem Finder saves character names, levels, builds, goals, optional resistance totals and caps, current attribute totals, named gear loadouts, optional upgrade drafts, the last pair compared and checklists in this browser under poe2-characters-v2. Your previous poe2-support-plans-v1 list is imported locally. Use a nickname and avoid personal information. Delete a character to remove its local progress. Clear site data to remove all lists. Exported JSON files contain the selected character and its progress. Pasted item text is processed in this tab. The weapon calculator keeps weapon values out of analytics. When you choose to save, this browser stores up to 30 named weapons and the last 10 saved comparisons with their stats, optional prices and timestamps under poe2-weapons-v1. Favorites and comparisons can be deleted independently. Raw tooltips are never saved. The planner does not save or send the raw text. Named loadouts store calculated attributes and, when complete, uncapped resistance totals and their caps. A copied gear checklist includes the destination loadout name, level, attribute and resistance gaps, and excluded skill names. A copied swap review includes skill names, attribute changes and resistance results. A copied skill link contains only the skill identifier.</p>
    <h2>Gear shopping lists</h2>
    <p>Save rates keeps up to six exchange rate snapshots and save times under poe2-gear-rates-v1 in this browser, shared across characters. Restore a snapshot manually or delete it in the currency converter. Clearing the inputs does not erase saved rates. No exchange rates are sent to analytics.</p>
    <p>Your shared list is stored in this browser under poe2-upgrades-v1. Personal lists are saved with the character and included in character exports. Each list stores up to 50 targets, budgets, costs, optional buy targets, priorities, purchase status, any separately entered paid cost and up to six recent manual quotes per target with available timestamps. Each list also keeps the time and totals by currency of the last applied price review. The summary contains no item names. It remains after individual edits or removals until you clear it or apply another review. Remove a target to delete its price history. Changing its name or currency or clearing a pending quote resets that history. Editing the paid cost keeps saved quotes. Undoing a purchase removes the separate paid cost. Review reminders appear only on the site. Analytics can record opening and applying a price review or reopening its summary with the tool and list type, without the item names or prices.</p>
    <h2>Optional measurement</h2>
    <p>If you choose Allow analytics, Google Analytics 4 may use cookies such as _ga to distinguish visits. We use page URLs, referring sources, device information, approximate location and events such as creating or switching characters, selecting, saving or reopening a skill, checking a support, saving or loading a gear setup, applying item bonuses from pasted text, calculating weapon DPS, saving and restoring weapon comparisons, opening the resistance calculator, item bonus calculator, gear check, skill comparison, support summary or level route, starting and completing a lag check, reaching the optional routing test, entering baseline readings, completing and saving a route comparison, links entering the viewport, guide opens, same-tab arrivals from selected guides to the weapon calculator, a first non-example weapon comparison within 30 minutes of arrival, arrivals from selected skill guides and the first save or support check for that skill within 30 minutes, and referral clicks to understand which pages help players.</p>
    <p>Referral events can include the partner name, the source page path and link placement. We can carry the entry placement and a selected guide’s path through a same-tab lag check and referral events, excluding query strings and fragments from that path. Ping values and spike counts stay in your browser. A click does not tell us whether you paid for anything. See <a href="https://policies.google.com/technologies/partner-sites">how Google uses data from partner sites</a>.</p>
    <h2>Change your mind</h2>
    <p>Choose No analytics to browse without loading our analytics tag. Your browser stores your preference locally under poe2-analytics-v1 until you change it or clear site data. If storage is blocked, the choice may only last until the page reloads.</p>
    <p>Reopen Cookie settings below to withdraw permission. This stops future measurement on this site after reloading. It does not erase past events. You can also clear cookies and site data in your browser.</p>
    <h2 id="advertising">Optional display advertising</h2>
    <p>The Rapid Shot Mercenary guide may offer one optional Adsterra banner. Only choosing Allow this ad loads it. This choice is separate from Google Analytics. Adsterra and its advertising partners may receive your IP address, browser details and site origin, and may use cookies or similar technologies for ad delivery and measurement.</p>
    <p>No thanks keeps the banner off. Remove ad removes the frame without deleting data already received. We do not save your ad preference across reloads. All guide content works without ads.</p>
    <h2>Sponsored guide links</h2>
    <p>With analytics enabled, we may count views and clicks on labeled guide placements by campaign, page and placement type. These events do not confirm a sale. Partners may pay for clicks, impressions or approved referrals. Their privacy policies apply when you visit them.</p>
    <h2>External sites</h2>
    <p>ExitLag may associate a visit with our referral code and reward us for eligible signups. Third-party sites apply their own privacy policies when you follow a link. For general questions, <Link href="/contact">contact the project</Link>.</p>
  </InfoPage>;
}
