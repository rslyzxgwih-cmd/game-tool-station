import { thirdRoutes } from "./thirdRoutes";
import { advancedRoutes } from "./advancedRoutes";
import { combatRoutes } from "./combatRoutes";
import type { Build } from "./content";

export type Route = {
  hero: string;
  style: string;
  skills: [string, string, string];
  summary: string;
  mechanic: string;
  start: string;
  pack: string;
  boss: string;
  upgrades: string[];
  mistake: string;
  alternative: string;
};

export const routes: Route[] = [
  {
    hero: "Witch", style: "Physical spell burst",
    skills: ["Bonestorm", "Bone Cage", "Profane Ritual"],
    summary: "Channel short volleys between enemy attacks. Spend Power Charges on crowded packs and keep a separate plan for bosses without corpses.",
    mechanic: "Bonestorm builds a volley of physical spell projectiles while you channel. The shrapnel can Impale enemies, but the payoff from those Impales applies to subsequent attack hits. Do not count it as a multiplier for your next spell volley.",
    start: "Use Bone Cage for nearby enemies while you work toward a tier 5 gem and 28 Intelligence. At level 14, try Bonestorm against a slow target. Learn how many spikes you can safely charge between its attacks before changing gear.",
    pack: "Step back from the first rush, cast Bone Cage if enemies close in, then release into the front rank. Once you have Profane Ritual, mark a corpse after the first kill. Wait for the ritual to finish before spending its Power Charge on a larger explosion.",
    boss: "Start with no charges and measure how often you can land short volleys. Move across the boss during its wind-up, then turn and channel during recovery. Save long channels for stationary phases. Skip the ritual when the arena has no usable corpse.",
    upgrades: ["Compare physical spell damage and spell levels on your casting gear. A weapon’s local attack damage is a poor comparison.", "Test cast speed against a fixed opening. Keep it if you release more spikes without running dry.", "If channels end because you must retreat, improve your defensive pool before adding more critical damage."],
    mistake: "Waiting for a full volley can turn a safe opening into a missed cast. Compare landed volleys across three boss cycles, including time spent dodging.",
    alternative: "poe2-witch-bone-spell-build"
  },
  {
    hero: "Warrior", style: "Timed mace strikes",
    skills: ["Perfect Strike", "Rolling Slam", "Shield Charge"],
    summary: "Use a mace to punish predictable openings with a timed fire wave. Keep a faster clearing option for packs that will not stand still.",
    mechanic: "Perfect Strike rewards releasing at the timing cue. Holding longer does not guarantee the wave. This route starts with a one-handed mace and shield so Shield Charge remains available.",
    start: "Practice moving through packs with Rolling Slam. At level 14 with 28 Strength and a tier 5 gem, put Perfect Strike on a separate key. On an isolated enemy, compare early, timed and late releases until you recognize the wave.",
    pack: "Line up the front monster with enemies behind it. If they are already surrounding you, move to the edge before charging. Use Rolling Slam to finish scattered targets rather than starting another channel for each one.",
    boss: "Bait a committed swing and move out of its path. Start charging as the attack ends, aim down the recovery path and release on the cue. If the boss turns early, abandon the attempt and reset.",
    upgrades: ["Compare the physical hit of two maces using timed releases. Part of the strike converts physical damage to fire.", "Relearn the timing after changing attack speed. Check mana costs during repeated attempts.", "If you switch to a two-handed mace, replace Shield Charge and reassess defense before testing a boss."],
    mistake: "An ordinary hit can look like a successful release up close. Practice against a line of enemies and watch whether the wave reaches the back row.",
    alternative: "poe2-warrior-fire-slam-build"
  },
  {
    hero: "Ranger", style: "Poison and delayed bursts",
    skills: ["Toxic Growth", "Poisonburst Arrow", "Escape Shot"],
    summary: "Plant pustules where the pack will stop, then poison them for a faster burst. Keep Poisonburst Arrow available for enemies that move too quickly.",
    mechanic: "Toxic Growth deals impact damage and leaves pustules with their own detonation timer. Poisoning the pustules accelerates the explosion and makes it stronger. Landing a poison on a distant enemy alone does not prove the setup worked.",
    start: "Begin with Poisonburst Arrow and a bow. At level 14 with 28 Dexterity and a tier 5 gem, cast Toxic Growth alone once. Then repeat with a poison burst overlapping the planted area. Compare the delay before deciding whether to build around it.",
    pack: "Aim at a doorway or a corner. Let the first pursuer reach the landing area and hit it with Poisonburst Arrow so the burst overlaps the pustules. Use Escape Shot if the pack crosses the patch before detonation.",
    boss: "Plant during a long animation. Against a moving boss, aim for its next stop and hold the second cast until it commits. If the target leaves repeatedly, use direct bow hits between setups.",
    upgrades: ["Check bow damage and Dexterity requirements before replacing your weapon.", "Prioritize consistent poison application to the patch. Test supports one at a time against the same pack.", "Track mana across a full plant-and-trigger cycle. Reduce repeated casts if the next cycle leaves you unable to escape."],
    mistake: "Covering the floor with new patches can hit the pustule limit while earlier patches are still waiting. Trigger the first group before planting again.",
    alternative: "poe2-ranger-poison-arrow-build"
  },
  {
    hero: "Ranger", style: "Delayed lightning bow",
    skills: ["Stormcaller Arrow", "Lightning Arrow", "Escape Shot"],
    summary: "Use delayed bolts to spread Shock through a pack and follow with direct arrows while the targets remain exposed.",
    mechanic: "The embedded arrow marks the location of a later bolt. The bolt can Shock an enemy and spread that Shock to nearby enemies. The initial arrow and the delayed strike need separate positioning decisions.",
    start: "Use a bow and work toward a tier 3 gem, level 6 and 14 Dexterity. Fire one arrow at a stationary target. Watch the interval between impact and the bolt before trying to lead moving enemies.",
    pack: "Shoot into the path of the first pursuer. Step back to bunch the pack around the arrow, then fire Lightning Arrow through the group after the bolt lands. Use Escape Shot to reset if enemies reach you first.",
    boss: "Wait until a boss commits to a cast or recovery animation. Place the arrow early enough for the delayed hit to connect. During a dash sequence, use direct shots and save mana for the next stationary window.",
    upgrades: ["Compare lightning attack damage on a bow against the same stationary target.", "Look for reliable Shock before investing further in effects that require a shocked enemy.", "If you fire faster than enemies settle, improve hit placement and mana sustain before chasing attack speed."],
    mistake: "A missed bolt cannot spread Shock. Track how many bolts land out of ten shots before blaming the build’s damage.",
    alternative: "poe2-ranger-lightning-arrow-starter-build"
  },
  {
    hero: "Sorceress", style: "Cold spell positioning",
    skills: ["Ice Nova", "Frostbolt", "Frost Bomb"],
    summary: "Cast Ice Nova around yourself when surrounded, or aim near a travelling Frostbolt to move the centre of the blast into a pack.",
    mechanic: "The origin of the nova matters more than the direction you face. A nearby Frostbolt can carry the blast away from you. A Cold Infusion can leave chilled ground, giving you another reason to plan where the wave begins.",
    start: "Start with a tier 1 Ice Nova and enough Intelligence to equip it. Practice a self-centred cast against approaching enemies. Add Frostbolt and aim near the projectile while it passes the first target. Compare where enemies are pushed in each case.",
    pack: "Send Frostbolt through the middle of the group, then trigger the nova as the projectile reaches the densest section. If a second group reaches you from behind, aim away from the projectile for a local cast.",
    boss: "Set Frost Bomb where the boss will stay for several pulses. Use its exposure window for ranged novas. After the bomb detonates, look for the Cold Infusion and place the next chilled patch along the boss’s approach.",
    upgrades: ["Test cast speed by counting how many novas you can place before Frostbolt leaves the pack.", "Compare cold spell damage and gem levels after confirming you can afford repeated casts.", "Keep enough defense to survive a missed remote cast. Cold control is less reliable against some bosses."],
    mistake: "If every nova appears at your feet, aim closer to the moving Frostbolt. If the projectile has already passed the pack, reposition instead of spending mana on an empty blast.",
    alternative: "poe2-sorceress-frostbolt-build"
  },
  ...combatRoutes,
  ...advancedRoutes,
  ...thirdRoutes,
];

export function asBuild(route: Route, id: number): Build {
  const title = `POE2 ${route.hero} ${route.skills[0]} Build`;
  return {
    id, title, fieldGuide: route, slug: title.toLowerCase().replaceAll(" ", "-"), class: route.hero.toLowerCase(),
    playstyle: route.style, difficulty: "Medium", coreSkills: route.skills,
    searchIntent: title.toLowerCase(), promise: route.summary, content: route.mechanic,
    goodFor: [route.style], notFor: [route.mistake], levelingPlan: [route.start, route.pack, route.boss],
  };
}
