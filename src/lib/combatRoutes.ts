import type { Route } from "./fieldGuides";

export const combatRoutes: Route[] = [
  {
    hero: "Ranger", style: "Bow control and crossfire",
    skills: ["Tornado Shot", "Ice Shot", "Escape Shot"],
    summary: "Put a vortex between two groups and feed arrows into it. Switch to direct fire when there is only one target left.",
    mechanic: "The tornado covers a fixed patch. Its slow buys time for a second shot, and copied arrows radiate outward. Place it just inside the pack so the copies have targets in more than one direction.",
    start: "Use Ice Shot as your clearing attack until level 41. Keep a bow equipped and check for 74 Dexterity before cutting the tier 11 gem. Practice placing a single vortex and firing one arrow through its centre.",
    pack: "Pull enemies through a doorway. Land the vortex behind the first enemy, step sideways to clear the shooting lane and feed it an arrow. Use Escape Shot when the front row reaches you.",
    boss: "Keep the boss near the rim while adds enter the centre. Compare the time to clear adds with a direct Ice Shot pass. Against a lone moving boss, skip the placement when it costs a full attack.",
    upgrades: ["Test Prolonged Duration I on stationary encounters.", "Prioritize a bow that improves your direct attack as well as pack clearing.", "Compare a second vortex with moving the first placement closer to the pack."],
    mistake: "Spacing two vortices in a line will not create an endless chain of copies. Spend the next shot on the group that still has targets.",
    alternative: "poe2-ranger-ice-shot-build"
  },
  {
    hero: "Ranger", style: "Lightning anchor detonation",
    skills: ["Magnetic Salvo", "Lightning Rod", "Shockchain Arrow"],
    summary: "Place a group of lightning anchors, lead enemies onto them and spend the anchors in one aimed salvo.",
    mechanic: "Lightning Rod supplies deliberate placements. Shockchain Arrow can leave another rod at the end of its chain. Salvo spends these objects, so the best time to fire depends on where the arrows finished.",
    start: "Use Lightning Rod with Lightning Arrow during the campaign. At level 41 try Shockchain Arrow on affected packs. Add Magnetic Salvo at level 52 with 92 Dexterity and a tier 13 gem.",
    pack: "Seed the second row with rods. Fire Shockchain into an afflicted target if one is available. Turn toward the final rod and release Salvo while the pack still surrounds the anchors.",
    boss: "Place rods where the boss ends a dash. Detonate once during recovery and count how many anchors remain. Against a teleporting target, prepare fewer rods per attempt.",
    upgrades: ["Compare Lightning Attunement with an empty support socket on equal anchor counts.", "Improve bow damage before adding another setup skill.", "Measure mana across placement and detonation together."],
    mistake: "A large number of arrows behind your character cannot help a forward salvo. Face the prepared area before firing.",
    alternative: "poe2-ranger-stormcaller-arrow-build"
  },
  {
    hero: "Ranger", style: "Frenzy clear with a single-target swap",
    skills: ["Spiral Volley", "Sniper's Mark", "Snipe"],
    summary: "Earn Frenzy Charges on a durable target, then spend them when enemies surround your path. Keep Snipe for isolated targets.",
    mechanic: "A critical hit consumes the mark and grants charges. Spiral Volley trades the stored charges for stronger arrows and chains. Each enemy can take one hit from the volley, so aim for more distinct targets.",
    start: "Build around a bow and a direct attack first. At level 22 test how consistently you activate the mark. Add the tier 13 volley at level 52 once you have 92 Dexterity.",
    pack: "Mark a rare near the entrance. Confirm the critical hit, then move diagonally through the first rank as you spin. Finish survivors from the safe end of the pass.",
    boss: "Reapply the mark when it is gone and aim a deliberate Snipe during recovery. Hold the volley for summoned enemies unless the movement itself gives you a safer position.",
    upgrades: ["Check critical hit reliability across several marks.", "Test Charge Profusion I on the mark before spending another socket on the volley.", "Compare charged passes with Perpetual Charge over several groups."],
    mistake: "If charges disappear early, look for another spender such as Barrage. Decide which attack should receive them before opening the fight.",
    alternative: "poe2-ranger-snipe-boss-build"
  },
  {
    hero: "Mercenary", style: "Grenade timing and terrain",
    skills: ["Cluster Grenade", "Oil Grenade", "Explosive Shot"],
    summary: "Control a narrow approach with oil, a delayed cluster and a crossbow shot that triggers nearby explosives.",
    mechanic: "The first explosion sends smaller grenades away from the centre. Explosive Shot lets you trigger grenades inside its blast. Decide whether you want the ring to spread before firing.",
    start: "Use Explosive Grenade early and learn the impact radius of Explosive Shot. Add Oil Grenade at level 31. The tier 13 cluster needs level 52 and 51 each in Strength and Dexterity.",
    pack: "Coat the entrance, bounce a cluster just behind the first enemy and wait for the ring to form. Aim Explosive Shot across the closest group of smaller grenades to catch the pursuers.",
    boss: "Try a natural fuse during a stationary phase. If the boss leaves before the second wave, trigger earlier on the next attempt. Keep one grenade ready for adds.",
    upgrades: ["Test Magnified Area I against a wide doorway.", "Check whether your reload finishes before the ring disperses.", "Upgrade fire damage only after comparing equally well placed volleys."],
    mistake: "Shooting every grenade on impact removes control over the landing pattern. Learn where the secondary ring settles before accelerating it.",
    alternative: "poe2-mercenary-grenade-leveling-build"
  },
  {
    hero: "Mercenary", style: "Charged crossbow lanes",
    skills: ["Plasma Blast", "Galvanic Rounds", "Emergency Reload"],
    summary: "Use quick rounds while moving and reserve the charged bolt for straight lanes or a long boss recovery.",
    mechanic: "The bolt pierces enemies and detonates on terrain. A target standing just in front of a wall gives you a useful test for blast placement. Extra bolts spread apart as they travel.",
    start: "Clear with Galvanic Rounds. Practice swapping clips and using Emergency Reload before committing to a full charge. Equip Plasma Blast at level 52 with 51 Strength and 51 Dexterity.",
    pack: "Step to one side until the leading enemies line up with the back wall. Charge from outside melee range, release down the line and switch to quick rounds for the survivors.",
    boss: "Wait for a long recovery and aim through the boss toward nearby terrain. After firing, use the instant reload only if there is enough time to charge again.",
    upgrades: ["Compare crossbows on the same firing lane.", "Test the smaller blast area of Concentrated Area against the same wall.", "Keep movement and defense high enough to reposition between charges."],
    mistake: "A faster reload does not solve a charge that starts too late. Count completed shots per phase before replacing the weapon.",
    alternative: "poe2-mercenary-high-velocity-boss-build"
  },
  {
    hero: "Mercenary", style: "Lightning ailment pulses",
    skills: ["Shockburst Shards", "Voltaic Grenade", "Galvanic Rounds"],
    summary: "Build a lightning ailment with grenade and beam hits, then switch ammunition for pulses on the affected target.",
    mechanic: "Voltaic Grenade opens an Electrocution buildup window. Galvanic Rounds supply further lightning hits. Shockburst fragments need an active lightning ailment to release their pulses.",
    start: "Practice Galvanic Rounds with a crossbow. At level 22 add the grenade and watch the difference between buildup and the finished ailment. At level 31 try Shockburst with 32 Strength and Dexterity.",
    pack: "Bounce the grenade in front of the densest group. Shoot the frontline as the blast lands. Switch only when an affected rare survives long enough to justify a second clip.",
    boss: "Watch the ailment icon. Spend the prepared clip during the active window, then return to buildup. If the icon drops before firing, compare an earlier reload with a shorter setup.",
    upgrades: ["Test Rapid Attacks I on a loaded clip.", "Compare reload time with the remaining ailment window.", "Keep enough mana for the next grenade after a full burst."],
    mistake: "An enemy with partial Electrocution buildup may still lack a lightning ailment. Verify the icon before judging the fragment damage.",
    alternative: "poe2-mercenary-lightning-crossbow-build"
  },
  {
    hero: "Sorceress", style: "Cold impact and crystal control",
    skills: ["Comet", "Frost Wall", "Frost Bomb"],
    summary: "Use a frost orb and a short wall to hold enemies near the landing point of a delayed Comet.",
    mechanic: "The wall determines where enemies pause. Frost Bomb applies exposure around its pulses. Aim the impact where those two areas overlap and leave a clear path behind your character.",
    start: "Use Frostbolt and Frost Bomb early. Add Frost Wall at level 31 to practice funneling groups. At level 41 and 74 Intelligence, try the tier 11 Comet with one support first.",
    pack: "Set the orb just ahead of the group and place a diagonal wall at its edge. Cast Comet at the corner where pursuers collect. Move sideways if the crystals break early.",
    boss: "Cast the bomb at the end of a movement pattern. Aim Comet beside the boss while the orb pulses. Avoid aiming at your own feet when a backward jump would put you into a hazard.",
    upgrades: ["Compare Unleash with a single cast during short openings.", "Check the cost of two consecutive impacts after raising gem levels.", "Improve cold spell damage once most casts land."],
    mistake: "A perfect wall can still block your own exit. Leave one flank open before committing to the delayed cast.",
    alternative: "poe2-sorceress-frostbolt-build"
  },
  {
    hero: "Sorceress", style: "Orb pathing and lightning payoff",
    skills: ["Ball Lightning", "Lightning Warp", "Lightning Conduit"],
    summary: "Guide a slow orb beside enemies, cast Conduit when Shock appears and keep Warp as a deliberate way to change position.",
    mechanic: "Repeated discharges reward time beside the target. Warping to the projectile consumes that path. Choose the movement only when reaching its destination is worth the remaining pulses.",
    start: "Level with Spark or Arc. Add Warp for cullable enemies at level 31. Learn Ball Lightning at level 41 with 74 Intelligence, then add Conduit at level 52 with 92 Intelligence.",
    pack: "Fire along the longest line of enemies. Check for a Shock, then cast Conduit across the group. Warp only after inspecting the ground beyond the pack.",
    boss: "Aim parallel to a slow approach. Compare the number of discharges before and after changing projectile speed. If Shock is unreliable, keep Arc available and delay Conduit.",
    upgrades: ["Try Multishot I for coverage across separate lanes.", "Check Shock uptime before investing in its payoff.", "Reserve mana for a movement spell after casting the cone."],
    mistake: "Warping immediately removes the orb before it can deliver repeated hits. Let it cross the target first unless you are escaping danger.",
    alternative: "poe2-sorceress-arc-build"
  },
  {
    hero: "Monk", style: "Power Charge strike chains",
    skills: ["Flicker Strike", "Killing Palm", "Ice Strike"],
    summary: "Prepare Power Charges with a culling strike, teleport through a suitable group and return to Ice Strike between chains.",
    mechanic: "Flicker spends charges on further teleports and cannot replace them during its own sequence. Treat the final weak enemy as a resource for the next encounter.",
    start: "Build a quarterstaff setup with Ice Strike and Killing Palm. Learn to spot the cull threshold without finishing every enemy. Flicker Strike needs level 52 and 51 each in Dexterity and Intelligence.",
    pack: "Soften a small group, finish a weakened target with Killing Palm and check the charge counter. Start Flicker on the near edge after looking for hazards among the possible destinations.",
    boss: "Use Ice Strike during isolated phases. When adds appear, cull one to restore charges and use a short chain only if landing near another target is safe.",
    upgrades: ["Compare physical staff hits before changing elemental bonuses.", "Try Perpetual Charge across multiple packs.", "Prioritize survival on landing over a longer sequence if you cannot recover safely."],
    mistake: "Spending every charge in an empty corridor leaves the next fight without a chain. Check the number of nearby targets first.",
    alternative: "poe2-monk-ice-strike-build"
  },
  {
    hero: "Monk", style: "Timed dash and bell detonation",
    skills: ["Gathering Storm", "Tempest Bell", "Tempest Flurry"],
    summary: "Build Combo with strikes, drop a bell on the attack line and time a dash through it toward a safe landing.",
    mechanic: "Gathering Storm first moves you backward. The charged dash crosses enemies and a perfect release can explode a bell on contact. The start and end positions both need open ground.",
    start: "Practice building Combo with Tempest Flurry and dropping Tempest Bell. At level 52 with 51 Dexterity and Intelligence, learn the tier 13 dash without the bell before combining them.",
    pack: "Build Combo at the edge, place the bell between two rows and check the space behind you. Start the channel, then release on the cue along the line of enemies.",
    boss: "Place the bell after a committed attack. Dash through its edge toward the safe side of the boss. Skip the bell if the target leaves before you finish building Combo.",
    upgrades: ["Test Window of Opportunity I against a stationary group.", "Compare staff upgrades on equally timed releases.", "Check whether your strike speed builds Combo within a safe opening."],
    mistake: "A wall can shorten your backward movement and change the dash line. Practice in an open lane before using the rotation in a corner.",
    alternative: "poe2-monk-tempest-bell-build"
  }
];
