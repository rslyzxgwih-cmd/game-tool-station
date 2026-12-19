import type { Route } from "./fieldGuides";

export const thirdRoutes: Route[] = [
  {
    hero: "Duelist",
    style: "Moving sword channel",
    skills: [
      "Cyclone",
      "Blade Conduit",
      "Intimidate"
    ],
    summary: "Carry lightning into a moving sword channel and steer along the edge of a pack.",
    mechanic: "Blade Conduit supplies Shocked Ground. Crossing that surface with Cyclone lets you take the element into a moving fight. Intimidate adds an opening for melee shockwaves.",
    start: "Start with Intimidate and a sword attack. At level 22 equip two swords or a two-handed sword for Cyclone. Add Conduit at 31.",
    pack: "Draw the first rank toward you. Cry as they approach, drop the nova and cross the patch toward the back rank in one shallow arc.",
    boss: "Lay ground at the end of a charge. Spin across the flank for one pass and release before the boss turns. Walk back through the patch if there is room.",
    upgrades: [
      "Check both weapon slots after swaps.",
      "Measure mana after two passes.",
      "Compare radius against contact time on a single target."
    ],
    mistake: "Circling too widely leaves the target inside your path but outside the damage radius.",
    alternative: "poe2-duelist-charged-slash-build"
  },
  {
    hero: "Duelist",
    style: "Bleed and rupture",
    skills: [
      "Haemorrhage",
      "Perforate",
      "Bloodhound's Mark"
    ],
    summary: "Drill a wound into a sturdy target and accelerate the bleed with long sword cuts.",
    mechanic: "Perforate supplies Bleeding on its final drill. Haemorrhage brings that damage forward. The Mark makes Blood Loss contribute to Heavy Stun and triggers an explosion when consumed.",
    start: "Practise the three cuts from level 6. Add Perforate at 14 for a repeatable opener and reserve the level 31 Mark for tougher enemies.",
    pack: "Pick the enemy with the most Life and mark it. Drill through the front rank and turn the long final cut toward nearby survivors.",
    boss: "Fit the drill into a long opening. Check for Bleeding before using Haemorrhage. After a Heavy Stun look for the consumed Mark before starting again.",
    upgrades: [
      "Prioritise completing the drill.",
      "Compare bleed duration after rupture.",
      "Time the first stun on a rare."
    ],
    mistake: "Starting with rupture spends the safest part of the opening before a wound exists.",
    alternative: "poe2-duelist-skewer-build"
  },
  {
    hero: "Duelist",
    style: "Fissure placement",
    skills: [
      "Earthrend",
      "Blade Plunge",
      "Intimidate"
    ],
    summary: "Aim the end of a fissure at a distant attacker while covering your feet with buried blades.",
    mechanic: "Earthrend rewards lining up enemies at different distances. Blade Plunge instead spreads delayed threats around your position. A two-handed sword keeps both available.",
    start: "At level 6 practise Earthrend against an unmoving enemy. Mark the blade distance visually and add Blade Plunge at 14.",
    pack: "Send a fissure through the front line toward a caster. Cry as the melee enemies close and plunge where followers will cross the outer blades.",
    boss: "Keep the boss near the endpoint during short openings. Switch to a plunge when the next animation anchors it near you.",
    upgrades: [
      "Check endpoint placement after moving.",
      "Compare the two stance patterns.",
      "Measure delayed hits separately."
    ],
    mistake: "Plunging after enemies have already crossed the area leaves explosions behind them.",
    alternative: "poe2-duelist-worldcutter-build"
  },
  {
    hero: "Duelist",
    style: "Two-handed release",
    skills: [
      "Worldcutter",
      "Earthrend",
      "Blade Plunge"
    ],
    summary: "Use quick fissures to test a lane before committing to a charged cleave.",
    mechanic: "The channel trades movement time for a prepared release. Blood and Sand change what remains after the sword lands, so choose the stance before the approach.",
    start: "Level with Earthrend and Blade Plunge. At 41 try an early Worldcutter release with a two-handed sword and increase charge time gradually.",
    pack: "Check the line with Earthrend. Channel as the front rank enters the corridor and release through the rear. Plunge if enemies reach both sides.",
    boss: "Use short fissures during movement. Start a channel only after the boss chooses a direction and release with time left to sidestep.",
    upgrades: [
      "Compare damage per completed channel.",
      "Test the wall across a narrow lane.",
      "Keep enough mana for a fallback fissure."
    ],
    mistake: "Waiting for maximum charge on every attempt can leave no time to dodge.",
    alternative: "poe2-duelist-earthrend-build"
  },
  {
    hero: "Duelist",
    style: "Lightning strikes",
    skills: [
      "Charged Slash",
      "Blade Conduit",
      "Shock and Awe"
    ],
    summary: "Build Glory from Shock and spend it when repeated sword hits can connect.",
    mechanic: "Charged Slash changes from a frontal cut to a projectile spin in Ready Stance. Shock and Awe turns a full Glory meter into a timed opportunity for melee bolts.",
    start: "Learn the basic arc at level 1. At 31 add the nova for surrounding packs. Fit the Glory skill at 52 once Shock is reliable.",
    pack: "Approach from one side and use the stance spin to reach across the group. Cast Conduit where the survivors converge and watch the Glory meter.",
    boss: "Save the weapon buff until the boss has stopped travelling. Stay close for direct cuts and break away as the next attack begins.",
    upgrades: [
      "Count actual Shocks per encounter.",
      "Compare chain coverage on separated packs.",
      "Check melee hits per buff."
    ],
    mistake: "Activating while the boss leaves wastes the part of the buff that needs contact.",
    alternative: "poe2-duelist-cyclone-build"
  },
  {
    hero: "Duelist",
    style: "Stun into Weakness",
    skills: [
      "Skewer",
      "Engage",
      "Sand Scour"
    ],
    summary: "Push an enemy toward a wall and turn a defensive step into a lunging strike.",
    mechanic: "Engage builds stun. Sand Scour can finish a primed target while stepping away. Skewer closes that gap and inflicts a larger Weakness during Heavy Stun.",
    start: "Use Engage and Sand Scour from the first sword fights. Add Skewer at 22 and watch the affected Life segment on a rare.",
    pack: "Drive the largest enemy toward terrain. Wait for the primed indicator, retreat with sand and lunge back through the opening.",
    boss: "Build toward a fresh Heavy Stun after the first application. Check immunity before trying to place another Weakness on the same boss.",
    upgrades: [
      "Measure stabs to prime.",
      "Keep retreat space behind you.",
      "Compare Weakness coverage during stun."
    ],
    mistake: "Repeated lunges before a fresh stun cannot keep adding Weaknesses.",
    alternative: "poe2-duelist-haemorrhage-build"
  },
  {
    hero: "Duelist",
    style: "Wind Blade execution",
    skills: [
      "Rending Dash",
      "Slicing Winds",
      "Engage"
    ],
    summary: "Earn charges from culls and turn them into attached Wind Blades for the next pass.",
    mechanic: "Rending Dash supplies Frenzy Charges on kills. Slicing Winds spends them to augment sword attacks. The next dash can activate attached blades immediately.",
    start: "Start with Engage. At 14 learn to spot highlighted enemies and dash through them. Add Slicing Winds at 22.",
    pack: "Soften the front row with stabs. Cull through two injured enemies, spend the charges and tag the next group before dashing back.",
    boss: "Carry charges into the fight if possible. Attach blades during a recovery and cross the flank. With no adds or charges return to ordinary sword hits.",
    upgrades: [
      "Count kills per pass.",
      "Check wind duration before refreshing.",
      "Compare damage with attached blades."
    ],
    mistake: "Spending every dash on entry can leave you unable to cash in a row of culls.",
    alternative: "poe2-duelist-skewer-build"
  },
  {
    hero: "Shadow",
    style: "Shade recall",
    skills: [
      "Shadow Assault",
      "Shroud",
      "Shadow Extraction"
    ],
    summary: "Leave a Shade on entry and recall it with the final dagger strike.",
    mechanic: "Shroud places a Shade where you start. Shadow Assault moves existing Shades toward the victim on its last strike. Extraction offers another Shade when a target is already Engulfed in Darkness.",
    start: "Learn Shroud at level 1. From 14 practise the full assault. Add Extraction at 22 only when you can recognise the required debuff.",
    pack: "Dash diagonally away from the first attacker. Pick a sturdy centre target for the three strikes and use Extraction on an engulfed survivor.",
    boss: "Place the first Shade near an exit. Complete the attack after the boss commits to a cast. Skip Extraction if the debuff is absent.",
    upgrades: [
      "Check the third hit first.",
      "Count Shades recalled per opening.",
      "Test dash distance near walls."
    ],
    mistake: "Interrupting the sequence after two hits repeatedly loses the recall.",
    alternative: "poe2-shadow-blade-vortex-build"
  },
  {
    hero: "Shadow",
    style: "Poison conversion",
    skills: [
      "Cobra Lash",
      "Viper Strike",
      "Pestilent Volley"
    ],
    summary: "Choose between converting a fresh poison and leaving knives in a poisoned enemy for gas.",
    mechanic: "Cobra Lash bases its replacement poison on the projectile hit. Pestilent Volley rewards a poisoned host. The order determines which effect you can rely on.",
    start: "Start with Viper Strike. At 6 learn the backwards jump and at 14 practise the conversion separately against a rare.",
    pack: "Dash to the nearest durable enemy and poison it. Jump back to lodge knives. Watch for gas and reapply ordinary Poison before throwing the lash.",
    boss: "Use a short stab when already close. Convert once and move away. Use the retreating volley only when the landing strip is clear.",
    upgrades: [
      "Compare projectile hit damage.",
      "Track fresh poison applications.",
      "Check how often knives lodge in the intended target."
    ],
    mistake: "A second conversion needs fresh regular Poison. Check the ailment before throwing again.",
    alternative: "poe2-shadow-shadow-assault-build"
  },
  {
    hero: "Shadow",
    style: "Impale extraction",
    skills: [
      "Blade Vortex",
      "Ethereal Knives",
      "Whirling Blades"
    ],
    summary: "Seed enemies with impaling knives and turn that preparation into orbiting blades.",
    mechanic: "Ethereal Knives creates space while Whirling Blades moves forward. Each supplies Impales that a nearby vortex can extract during a channel.",
    start: "Start with the backwards fan. At level 22 add the forward spiral and at 41 practise a short extraction after each attack.",
    pack: "Throw into a narrow group and spin past its outside edge. Stop within extraction range and channel until nearby Impales run low.",
    boss: "Throw from close range for overlap. Use a short channel during recovery and renew the supply of knives before repeating.",
    upgrades: [
      "Check fan overlap.",
      "Count blades from one pass.",
      "Compare channel time against incoming attacks."
    ],
    mistake: "Continuing to channel after the available Impales are spent delays the next set of blades.",
    alternative: "poe2-shadow-shadow-assault-build"
  },
  {
    hero: "Shadow",
    style: "Freeze and shatter",
    skills: [
      "Freezing Trap",
      "Concussive Trap",
      "Detonate"
    ],
    summary: "Control a choke point with a delayed cold burst followed by a concussion.",
    mechanic: "The cold trap has several explosions. Concussion benefits from a frozen target. Manual triggering fixes the order but does not guarantee enough time for Freeze.",
    start: "Learn the smaller bursts at level 1. Add concussion at 6 and test manual triggering at 31.",
    pack: "Place cold at the turn and concussion farther along the path. Let followers enter the bursts and wait for visible ice before the second throw if needed.",
    boss: "Lead the end of a dash with cold. Check Freeze before committing concussion for shatter. Otherwise use it for stun buildup.",
    upgrades: [
      "Count freezes before impact.",
      "Adjust spacing between throws.",
      "Check trigger order on a stationary enemy."
    ],
    mistake: "Triggering both instantly can spend concussion before enough cold hits land.",
    alternative: "poe2-shadow-fire-trap-build"
  },
  {
    hero: "Shadow",
    style: "Ignite and retreat",
    skills: [
      "Fire Trap",
      "Freezing Trap",
      "Contingency Plan"
    ],
    summary: "Use cold bursts to slow an approach and leave enemies burning while you reposition.",
    mechanic: "The first trap buys time for a fire placement. Contingency Plan supplies extra throws during a difficult wave at the cost of delaying recovery.",
    start: "Practise cold placement first. Add Fire Trap at 14 and learn its Ignite duration. Introduce the reserve at 41.",
    pack: "Cover a corner with cold and throw fire where the first enemy pauses. Move toward the next corner while checking which enemies still burn.",
    boss: "Place fire under a committed attack. Keep walking during the burn and spend reserve throws only if the boss stays within reach.",
    upgrades: [
      "Measure ignites per ten throws.",
      "Track burn gaps.",
      "Check available throws after the reserve ends."
    ],
    mistake: "Using the reserve on approach can leave cooldowns empty during the safest damage window.",
    alternative: "poe2-shadow-freezing-trap-build"
  },
  {
    hero: "Shadow",
    style: "Bomb placement",
    skills: [
      "Cluster Trap",
      "Electrocution Trap",
      "Detonate"
    ],
    summary: "Plant delayed bombs around a target and electrify the Impales they leave behind.",
    mechanic: "The initial trap and bombs can both apply Impale. The electric effect needs existing Impales, so a single simultaneous volley may be too early.",
    start: "Learn manual triggers and electric placement at 31. At 52 add the cluster and watch where the delayed bombs land.",
    pack: "Throw the cluster into the centre. Trigger as pursuers reach it and place the electric trap after confirming hits.",
    boss: "Aim at the landing point of a leap. Detonate before the next movement and delay electricity until Impales are visible.",
    upgrades: [
      "Count bomb overlaps.",
      "Verify the first Impale.",
      "Compare natural delays with manual timing."
    ],
    mistake: "An electric blast that arrives first cannot electrify Impales from later bombs.",
    alternative: "poe2-shadow-freezing-trap-build"
  },
  {
    hero: "Witch",
    style: "Captured minion",
    skills: [
      "Bind Spectre",
      "Bone Cage",
      "Skeletal Warrior"
    ],
    summary: "Bind a defeated monster and test how its spirit behaves alongside a basic front line.",
    mechanic: "Binding transforms the gem. Your choice of monster changes the summon and its reservation, so compare behaviour with the same supporting minions.",
    start: "Use warriors and Bone Cage before level 22. With 41 Intelligence find an eligible body and bind it before using any corpse skill.",
    pack: "Let warriors make contact first. Cast Bone Cage near approaching flankers and watch whether the spectre stays in range of the main group.",
    boss: "Bring the spirit already bound. After the boss moves check how quickly it resumes attacking and use the cage to manage adds.",
    upgrades: [
      "Check free Spirit after binding.",
      "Compare travel time between packs.",
      "Record downtime after a minion falls."
    ],
    mistake: "Consuming the corpse first removes the target needed by the unbound gem.",
    alternative: "poe2-huntress-tame-beast-build"
  },
  {
    hero: "Huntress",
    style: "Rare Beast companion",
    skills: [
      "Tame Beast",
      "Spear Throw",
      "Disengage"
    ],
    summary: "Capture a living Rare Beast and fight at spear range while tracking your companion.",
    mechanic: "Wisps must be active when the Beast dies. After capture the gem provides a reviving companion, changing your focus from timing the kill to keeping the enemy in reach.",
    start: "Practise spear throws and a retreat first. At level 22 with 41 Dexterity socket Tame Beast and check both rarity and monster category.",
    pack: "Clear nearby threats and lower the chosen Beast carefully. Apply wisps while it is alive and finish it promptly. Check the changed gem before leaving.",
    boss: "Enter with the companion summoned. Throw from one flank and use Disengage to avoid an attack without drawing the boss far away.",
    upgrades: [
      "Check companion requirements.",
      "Measure time spent chasing.",
      "Compare recovery after a knockdown."
    ],
    mistake: "Killing the Beast before applying wisps misses the capture even if the corpse remains.",
    alternative: "poe2-witch-bind-spectre-build"
  }
];
