import type { Route } from "./fieldGuides";

export const advancedRoutes: Route[] = [
  {
    hero: "Warrior",
    style: "Pillar placement",
    skills: [
      "Earthshatter",
      "Infernal Cry",
      "Seismic Cry"
    ],
    summary: "Set a pillar beside the next group and break it with a warcry while enemies are within reach.",
    mechanic: "The fissure hits along its path but the pillar appears at the endpoint. Plan the endpoint first, then choose the line that crosses the most enemies.",
    start: "Begin with a mace and Infernal Cry. At level 22 add Earthshatter and practice with a single pillar. Add Seismic Cry at level 41 once stun timing is familiar.",
    pack: "Fire a fissure from the doorway toward the back rank. Move near the pillar, turn to keep your exit clear and cry when pursuers reach the stone.",
    boss: "Place one pillar as the boss winds up. Detonate during recovery. If the boss is primed for stun, use Seismic Cry and follow with a slam.",
    upgrades: [
      "Check mace hit damage",
      "Count overlapping explosions",
      "Reserve mana for the cry"
    ],
    mistake: "Standing near the beginning of a long fissure can put the pillar outside cry range. Step toward the endpoint before replacing the gem.",
    alternative: "poe2-warrior-earthquake-leveling-build"
  },
  {
    hero: "Warrior",
    style: "Defensive shatter",
    skills: [
      "Shield Wall",
      "Shield Charge",
      "Fortifying Cry"
    ],
    summary: "Control one side of a fight with an armoured shield and choose when to turn the barrier into damage.",
    mechanic: "Shield Charge and a warcry both shatter wall segments. Decide whether to spend the barrier on a charge or on a stationary defensive action.",
    start: "Equip an armoured shield and practice short charges. At level 22 learn the wall. Add Fortifying Cry at level 31 to gain a stationary trigger.",
    pack: "Set the wall across half a corridor. Let enemies stack behind it and charge through from the open flank. Keep one lane available for retreat.",
    boss: "Place the wall just beside the boss. Trigger it with Fortifying Cry when moving forward would be unsafe, then use a shield hit to trigger a wave.",
    upgrades: [
      "Check the shield base",
      "Compare segment coverage",
      "Improve recovery after contact"
    ],
    mistake: "Casting Fortifying Cry immediately after placement can destroy your cover too early. Use the cry before placing the wall if you need Guard first.",
    alternative: "poe2-warrior-shield-leveling-build"
  },
  {
    hero: "Warrior",
    style: "Physical fissures",
    skills: [
      "Sunder",
      "Armour Breaker",
      "Rolling Slam"
    ],
    summary: "Break a durable enemy’s armour before sending a physical wave through it and the pack behind it.",
    mechanic: "A full armour break allows Sunder to apply its additional physical vulnerability. Against groups, nearby enemies also turn into sources of secondary shockwaves.",
    start: "Use Rolling Slam for early groups and Armour Breaker on rares. At level 31 with 57 Strength, test Sunder using the same mace.",
    pack: "Line up enemies in a narrow approach. Use Sunder from the edge and reposition between waves. Save the armour setup for anything that survives.",
    boss: "Use Armour Breaker in short openings until the indicator confirms a full break. Follow with Sunder and continue physical attacks while the debuff lasts.",
    upgrades: [
      "Compare physical mace damage",
      "Time the full armour break",
      "Check wave coverage on a line"
    ],
    mistake: "Knockback from Armour Breaker can move smaller enemies out of formation. Skip that step if the first wave already clears the pack.",
    alternative: "poe2-warrior-boneshatter-build"
  },
  {
    hero: "Warrior",
    style: "Stun into Glory",
    skills: [
      "Hammer of the Gods",
      "Rolling Slam",
      "Boneshatter"
    ],
    summary: "Turn repeated Heavy Stuns into a delayed hammer hit reserved for a predictable target.",
    mechanic: "Rolling Slam helps prime a target. Boneshatter converts that opening into a Heavy Stun. Glory comes from the stun, so count the events that actually advance the gauge.",
    start: "Practice stopping your early attack when the enemy is primed. At level 52 with 92 Strength, add the hammer without changing the two skills that fund it.",
    pack: "Move through the leading rank and strike a primed enemy. Chain the resulting pressure into the next group. Save a full gauge for a rare that can survive the delay.",
    boss: "Observe one attack cycle before using Glory. Drop the hammer as a long recovery begins and keep your exit free while it falls.",
    upgrades: [
      "Measure successful Heavy Stuns",
      "Upgrade weapon damage",
      "Test landing accuracy across three casts"
    ],
    mistake: "A full gauge is permission to cast, not a deadline. Waiting through a short dash can save an entire buildup cycle.",
    alternative: "poe2-warrior-boneshatter-build"
  },
  {
    hero: "Warrior",
    style: "Branching fire slams",
    skills: [
      "Volcanic Fissure",
      "Rolling Slam",
      "Molten Forge"
    ],
    summary: "Prepare an anvil and a molten path, then bring a second slam down on the live branch.",
    mechanic: "The anvil rewards deliberate strikes. The fissure rewards a different slam used on its path. These are separate jobs and the anvil is optional in short fights.",
    start: "Start with Molten Forge and Rolling Slam. Use a mace strike on the anvil and inspect the buff. At level 22 add the fissure to learn the trigger independently.",
    pack: "Lay a branch under the first group. Use Rolling Slam while standing on the glowing line and follow the aftershock toward the next pack.",
    boss: "Prepare the anvil during downtime. When the boss stops, place the fissure through its feet and slam before the branch fades.",
    upgrades: [
      "Compare active branch duration",
      "Check fire scaling with equal stacks",
      "Keep the second slam affordable"
    ],
    mistake: "Repeatedly casting the fissure itself misses the different-slam condition. Alternate skills before testing another support.",
    alternative: "poe2-warrior-fire-slam-build"
  },
  {
    hero: "Witch",
    style: "Delayed curse burst",
    skills: [
      "Hexblast",
      "Despair",
      "Essence Drain"
    ],
    summary: "Let a curse mature on a durable pack while a chaos debuff deals damage, then detonate before enemies leave the area.",
    mechanic: "Despair takes time to apply. Once active it lowers chaos resistance until Hexblast removes it. Half the curse duration is the important checkpoint for a larger burst.",
    start: "Level with Essence Drain. At level 31 learn Despair’s application delay. Add Hexblast at level 41 and compare two casts at different curse ages.",
    pack: "Curse the centre, tag the strongest enemy with Essence Drain and kite in a small arc. Detonate while several cursed enemies still overlap.",
    boss: "Keep the curse during sustained damage. Spend it before the target leaves or after half its duration, then refresh before your next damage cycle.",
    upgrades: [
      "Time the active curse",
      "Test area on clustered enemies",
      "Check mana across two curse cycles"
    ],
    mistake: "Longer curses also delay the halfway point. A duration increase can make the stronger burst harder to fit into a short phase.",
    alternative: "poe2-witch-chaos-leveling-build"
  },
  {
    hero: "Witch",
    style: "Sustained melee minions",
    skills: [
      "Skeletal Reaver",
      "Pain Offering",
      "Skeletal Cleric"
    ],
    summary: "Keep melee skeletons attacking through a controlled enrage window with a protected offering and a healer when Spirit allows.",
    mechanic: "Reavers gain pressure from Rage. Pain Offering strengthens nearby attackers but costs a skeleton. A cleric can reduce downtime when repeated casualties interrupt the attack.",
    start: "Start with a skeleton line and learn the offering at level 14. Add Reavers at level 31. At level 52 compare one Cleric with the attacker its Spirit cost displaces.",
    pack: "Wait for Reavers to engage. Set the spike just behind them, then command enrage. Follow the advancing group without replacing the spike for every straggler.",
    boss: "Let the boss finish moving, check the front line and command during recovery. Replace the spike only if enough attackers remain close to benefit.",
    upgrades: [
      "Check available Spirit",
      "Measure spike lifetime",
      "Compare damage over a complete revival cycle"
    ],
    mistake: "An army that spends the buff running across the room gains little. Delay the command until several Reavers are already swinging.",
    alternative: "poe2-witch-fire-minion-build"
  },
  {
    hero: "Witch",
    style: "Cold minion control",
    skills: [
      "Skeletal Frost Mage",
      "Skeletal Brute",
      "Bone Offering"
    ],
    summary: "Protect a skeleton frontline with timed shields and choose when a brute should spend Freeze for an explosion.",
    mechanic: "Frost Mages and Bone Offering provide different defensive windows. The brute’s command can spend Freeze, so use it when control has already bought enough time.",
    start: "At level 14 add a Frost Mage beside a frontline skeleton. Try Bone Offering at level 41. Add a Brute at level 52 only after checking Spirit costs.",
    pack: "Move the frontline into contact and command the icy shield first. Use the offering after the initial exchange. Command the brute when frozen targets are close to it.",
    boss: "Protect minions before an area hit. Against a boss that rarely freezes, judge the brute by its frontline uptime rather than its conditional explosion.",
    upgrades: [
      "Check minion survival",
      "Compare Spirit allocation",
      "Stagger the two defensive windows"
    ],
    mistake: "Using every command at once can leave no protection for the next attack. Track the first shield before spending a skeleton.",
    alternative: "poe2-witch-fire-minion-build"
  },
  {
    hero: "Witch",
    style: "Decay channel",
    skills: [
      "Soul Extraction",
      "Profane Ritual",
      "Despair"
    ],
    summary: "Build a corpse-assisted chaos channel for packs and keep a separate damage plan for arenas without bodies.",
    mechanic: "Profane Ritual can apply Decay near a marked corpse. Soul Extraction spends Decay from targets in front of you. A generic chaos debuff alone does not establish that condition.",
    start: "Level with a reliable chaos spell such as Essence Drain. Add Profane Ritual at level 22 and Despair at 31. At 41 test the channel against a target visibly affected by Decay.",
    pack: "Secure one kill. Curse the remaining group and mark a corpse beside it. Wait for Decay, face the survivors and use a short channel before they surround you.",
    boss: "Use fallen adds only when they are near the boss. Without a corpse or another verified Decay source, rely on the backup spell rather than waiting in melee range.",
    upgrades: [
      "Check Decay availability",
      "Compare channel duration",
      "Reserve mana to retreat and recast"
    ],
    mistake: "The ritual can finish and grant a charge even if the boss moved away. Check the enemy debuff instead of using your charge counter as proof.",
    alternative: "poe2-witch-corpse-starter-build"
  },
  {
    hero: "Druid",
    style: "Rooted lanes",
    skills: [
      "Entangle",
      "Thrashing Vines",
      "Tornado"
    ],
    summary: "Hold enemies on a root path and use delayed vines where that path meets a narrowing lane.",
    mechanic: "Entangle slows enemies near the fissure. Thrashing Vines covers a chosen patch, while Tornado pulls nearby enemies together. The spell differs from the bow skill Tornado Shot.",
    start: "Start with Entangle at level 1. Practice leading enemies along its length. Add Thrashing Vines at level 31 and Tornado at level 41 with 41 Strength and Intelligence.",
    pack: "Lay the roots through the approach. Drop the storm at the narrow end and cast vines where the group gathers. Step backward along the same line.",
    boss: "Aim roots across the predicted stopping point. Place vines directly over the target and treat any movement from the pull as optional.",
    upgrades: [
      "Check attachment duration",
      "Compare average vine contacts",
      "Test physical damage on plain ground"
    ],
    mistake: "Casting at the fastest pursuer can put the whole patch ahead of the group. Let the roots slow the pack before choosing the centre.",
    alternative: "poe2-druid-elemental-hybrid-build"
  },
  {
    hero: "Druid",
    style: "Bear charge",
    skills: [
      "Rampage",
      "Ferocious Roar",
      "Furious Slam"
    ],
    summary: "Build Rage near the pack and choose between a long charging pass and a short stationary slam.",
    mechanic: "The standard roar supplies Rage when enemies are nearby. Rampage extends its channel with that resource, while Furious Slam can spend the same pool for wider shockwaves.",
    start: "Equip a talisman and practice Furious Slam. At level 22 use the roar without a socketed replacement. Add Rampage at level 41 and learn the stopping distance with no Rage.",
    pack: "Roar as enemies arrive. Run along the longest line and release near the final group. Use a short slam to clear targets that survived behind you.",
    boss: "Charge along the edge of a large target. Release before crossing the arena and switch to a stationary slam if space is tight.",
    upgrades: [
      "Measure Rage per roar",
      "Count slams that connect",
      "Build defense for the landing"
    ],
    mistake: "Spending Rage on a large slam immediately before charging can shorten the run. Choose which action needs the resource first.",
    alternative: "poe2-druid-bear-slam-build"
  },
  {
    hero: "Druid",
    style: "Wyvern resource control",
    skills: [
      "Flame Breath",
      "Oil Barrage",
      "Wing Blast"
    ],
    summary: "Use a backward wingbeat to open space, then choose which wyvern attack should spend the next Power Charge.",
    mechanic: "A charged Oil Barrage changes into an electrified channel without oil ground. Flame Breath can use a charge to stretch its Rage budget. Test each spender separately.",
    start: "Start with a talisman and a reliable attack. Learn Wing Blast as a retreat, add Oil Barrage at level 31 and test short Flame Breath channels at level 52.",
    pack: "Aim the barrage down a line, check whether it left oil and use the wingbeat if enemies reach you. Start breathing fire only when there is room to finish safely.",
    boss: "Reserve a charge for breath when a long recovery is coming. If no Rage is available, use a shorter pass and prioritize the landing tile.",
    upgrades: [
      "Check starting Rage",
      "Compare charged and uncharged breath",
      "Keep room for a retreat"
    ],
    mistake: "Do not count on both a charged barrage and charged breath from one Power Charge. Check the resource after the first cast.",
    alternative: "poe2-druid-volcano-build"
  },
  {
    hero: "Druid",
    style: "Werewolf cold attacks",
    skills: [
      "Lunar Blessing",
      "Lunar Assault",
      "Arctic Howl"
    ],
    summary: "Build freeze pressure with claw swipes, then time the howl and the lunar buff around a sustained melee opening.",
    mechanic: "The howl rewards primed or frozen targets. Lunar Blessing spends available Rage for duration. A longer buff pays off only if the wolf can remain in contact.",
    start: "Use a talisman and Lunar Assault from the campaign start. Add Arctic Howl at level 14. At level 52 check your Rage source before planning around extended blessing time.",
    pack: "Sweep the first row with the cold arc. Howl when a target is primed and keep swiping through the group. Save the blessing for packs that survive the opening.",
    boss: "Activate the blessing after the boss finishes a dash. Aim swipes through the centre and retreat when movement resumes, even if moonbeams are still active.",
    upgrades: [
      "Compare freeze buildup",
      "Check Rage at activation",
      "Measure attacks per blessing"
    ],
    mistake: "A long buff during a forced retreat adds no melee hits. Improve contact time before investing further in duration.",
    alternative: "poe2-druid-werewolf-build"
  },
  {
    hero: "Huntress",
    style: "Ailment Glory",
    skills: [
      "Spear of Solaris",
      "Lightning Spear",
      "Storm Lance"
    ],
    summary: "Build Glory with confirmed ailments and spend it on a spear impact that leaves repeated pulses at the target location.",
    mechanic: "Storm Lance can keep hitting a fixed area while you reposition. Lightning Spear covers spaced enemies. Check actual Shock applications because lightning hits alone do not prove Glory gain.",
    start: "Level with a spear and practice placing Storm Lance at a choke. Compare Glory gains once Spear of Solaris becomes available at level 52 with 92 Dexterity.",
    pack: "Place the lance at the back of the pack. Throw through the first target and watch for Shock. Keep full Glory for the rare at the next stopping point.",
    boss: "Wait for a committed attack and check your backward landing zone. Throw where the boss will remain through the beam pulses and move along the edge of the area.",
    upgrades: [
      "Check Shock frequency",
      "Improve spear hits",
      "Compare pulses per throw"
    ],
    mistake: "Spending Glory on a target already leaving the area can waste the beam. Delay the throw until you know the recovery pattern.",
    alternative: "poe2-huntress-lightning-spear-build"
  },
  {
    hero: "Huntress",
    style: "Spear control and collapse",
    skills: [
      "Whirlwind Lance",
      "Thunderous Leap",
      "Spear Throw"
    ],
    summary: "Slow the approach with a thrown whirlwind, keep shooting from outside and enter only when knockback will help.",
    mechanic: "The whirlwind controls space while you stay out. Crossing into it spends that control for a burst. Both the lance and a basic spear throw can use Frenzy Charges.",
    start: "Start with Spear Throw and a spear. Add Thunderous Leap at level 31. At level 41 practice walking into a fresh whirlwind before combining movement skills.",
    pack: "Throw ahead of the leading enemy. Shoot into the group while it gathers, then approach from a safe side to collapse the vortex. Keep the leap for repositioning.",
    boss: "Set the whirlwind beside a predictable recovery point. Use it to control adds or deliberately step through for damage. Keep the next landing outside ground hazards.",
    upgrades: [
      "Compare uncharged throws",
      "Track Frenzy spending",
      "Check the direction of knockback"
    ],
    mistake: "Leaping into the control area too soon can end it before the group arrives. Pick the landing point before throwing the lance.",
    alternative: "poe2-huntress-spearfield-build"
  }
];
