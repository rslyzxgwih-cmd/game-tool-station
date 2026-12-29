// 遇到具体战斗问题时可复现的排查步骤。用完整路径区分技能和流派。
export const combatChecks: Partial<Record<string, readonly [problem: string, check: string]>> = {
  "/skills/essence-drain": [
    "The first projectile hits the wrong enemy",
    "Line up the rare on the open side of the pack. If a smaller monster intercepts the shot, step sideways before recasting. Compare how long you can keep moving between successful hits.",
  ],
  "/skills/contagion": [
    "The pack survives the first kill",
    "Check where the marked enemy dies. A runner at the edge can waste the opening. Start on a fragile monster surrounded by other targets, then focus just that monster until the effect spreads.",
  ],
  "/skills/charged-staff": [
    "The buff is missing at the boss",
    "Start a trial with no stored charges. Note the first safe moment you can activate the buff. Keep an attack available for the opening phase if your usual source of charges depends on killing weaker monsters.",
  ],
  "/skills/gas-grenade": [
    "The cloud stays behind the fight",
    "Place the next grenade on your retreat path, then back through it. If ranged enemies stay outside the cloud, break their line of sight around a corner before spending another grenade.",
  ],
  "/skills/escape-shot": [
    "The retreat ends against a wall",
    "Check the space behind your character before firing. In a narrow room, step toward the middle first and aim along the longest clear lane. Keep a dodge available in case the landing is crowded.",
  ],
  "/skills/glacial-cascade": [
    "The wave passes through a moving boss",
    "Wait for the boss to finish a dash, then aim along its next approach. Compare where the end of the wave lands before investing in faster attacks.",
  ],
  "/skills/permafrost-bolts": [
    "The freeze ends during a reload",
    "Check your remaining ammunition just before the freeze. Reload during an earlier retreat or prepare a different follow-up so the first action during the freeze deals damage.",
  ],
  "/skills/fangs-of-frost": [
    "The enemy leaves spear range",
    "Try the opening strike after the enemy commits to an attack. If you spend the next action chasing, cut the sequence short and reset at the edge of its reach.",
  ],
  "/skills/vine-arrow": [
    "Ranged enemies ignore the vines",
    "Try placing the effect where archers already stand. On the next pack, move behind cover and put the vines at the corner where the archers must approach. Keep the placement that buys a clean second shot.",
  ],
  "/skills/enfeeble": [
    "The curse costs a defensive move",
    "Try applying it from cover before the first volley. Count flask uses through the whole room, including hits taken while casting. If one enemy causes most of the damage, prioritize catching that enemy in the area.",
  ],
  "/skills/wind-blast": [
    "You keep chasing after the push",
    "Aim toward a wall or across a doorway. Check whether your next quarterstaff attack reaches the displaced enemies without a forward step. Save the blast for creating space when it pushes them too far.",
  ],
  "/skills/wing-blast": [
    "Only the front rank gets hit",
    "Approach diagonally so the far side of the pack enters your line of attack. If the pack splits, move around the outer edge before using another blast.",
  ],
  "/skills/shockwave-totem": [
    "The pulses miss during a chase",
    "Drop the totem beside a corner and turn back toward it after the first pulse. Count how many pulses reach the rare before replacing the totem. Repeated replacements can consume the time saved by automated attacks.",
  ],
  "/skills/ember-fusillade": [
    "The volley fires into an empty lane",
    "Build fewer embers before a moving enemy changes direction. Against a stationary target, compare the longer setup and include time spent waiting for release when judging damage.",
  ],
  "/skills/fury-of-the-mountain": [
    "The heavy attack gets interrupted",
    "Use a lighter bear attack to learn the end of a boss combo. Commit to the heavier action only after the last hit, leaving enough time to get clear of the next attack.",
  ],
  "/skills/thunderstorm": [
    "A second storm does little",
    "Watch the enemy position through the first storm. If the pack follows you out, circle the edge instead of retreating in a straight line. Place the next storm at the new stopping point.",
  ],
  "/skills/blood-hunt": [
    "The extra setup slows clearing",
    "Separate the first bleed from the follow-up. If the enemy is already close to death when the bleed starts, move to the next target. Reserve the full sequence for a durable rare and compare total fight time.",
  ],
  "/skills/primal-strikes": [
    "The opening works but the follow-up misses",
    "Count how many hits connect before the enemy turns. Try stepping to its flank after the first safe sequence. If that costs a dodge, shorten the next sequence instead.",
  ],
  "/skills/vulnerability": [
    "The curse seems to change nothing",
    "Check which part of your main hit still deals physical damage after conversion. Time a fight against the same enemy type from the first curse cast through the final hit, keeping all weapon and support choices fixed.",
  ],
  "/skills/siphoning-strike": [
    "The target loses Shock before contact",
    "Look for Shock immediately before the strike. If closing the gap uses most of the window, apply Shock from closer range. Repeat on a durable enemy so a killing hit cannot hide the result.",
  ],
  "/builds/poe2-monk-leveling-build": [
    "The pack opener fails on bosses",
    "Enter a fight without spare charges. Use your ordinary quarterstaff attack until the boss pauses. If a finisher requires a weak enemy, save that slot in your sequence for a wave of adds.",
  ],
  "/builds/poe2-warrior-slam-starter-build": [
    "A second swing costs a flask",
    "Stop after one slam and move behind the enemy. If this repeatedly saves a flask, shorten your sequence. If the first slam barely dents a normal pack, compare the weapon before adding another setup skill.",
  ],
  "/builds/poe2-sorceress-spark-starter-build": [
    "Open ground feels much slower",
    "Compare a doorway with an open clearing using the same number of casts. In the clearing, move so the pack approaches in a narrow line and aim into its path. Check mana after the last survivor falls.",
  ],
  "/builds/poe2-druid-hybrid-starter-build": [
    "Switching styles leaves a gap",
    "Try clearing one room entirely with the ranged opener. In the next room switch to melee only when enemies reach you. Count the hits taken during transitions and keep one reliable escape available in both setups.",
  ],
  "/builds/poe2-witch-fire-minion-build": [
    "Enemies rush past the skeletons",
    "Hold the first cast until the melee skeletons engage. Watch whether your ranged minions can attack from their positions. If a doorway blocks them, retreat into the previous room and let enemies follow.",
  ],
  "/builds/poe2-witch-corpse-starter-build": [
    "There is no body for the first cast",
    "Practice the first ten seconds of a boss encounter using the backup damage skill. Decide how to secure the first kill in an add wave before spending sockets on corpse effects.",
  ],
  "/builds/poe2-witch-curse-support-build": [
    "The group kills targets before the curse lands",
    "Ask which enemy slows the group down. Precast on that rare while teammates finish the pack. Compare time spent retreating and healing, as well as the number of enemies cursed.",
  ],
  "/builds/poe2-witch-bone-spell-build": [
    "The channel leaves no room to dodge",
    "Fire a short Bonestorm volley immediately after using Bone Cage. Keep enough mana for the next defensive cast. Extend by one small step only if the last volley finished before the next enemy attack.",
  ],
  "/builds/poe2-warrior-earthquake-leveling-build": [
    "The aftershock lands behind the pack",
    "Put the first hit where you plan to stop retreating. Lead enemies back over that area instead of immediately attacking a second location. Against a mobile boss, wait for a longer recovery animation.",
  ],
  "/builds/poe2-warrior-boneshatter-build": [
    "A setup swing kills the intended target",
    "Start with a tougher enemy in the middle of the group. Watch for the opportunity to use Boneshatter before committing a second setup swing. Keep a simpler clear attack for fragile packs.",
  ],
  "/builds/poe2-warrior-shield-leveling-build": [
    "Shield Charge leaves your back exposed",
    "Aim for the near corner of a pack and turn toward the ranged enemies after landing. Compare the number of threats behind you with a charge straight through the middle.",
  ],
  "/builds/poe2-warrior-fire-slam-build": [
    "Your setup expires while you approach",
    "Begin the setup closer to the point of impact. If you still need to chase, open with Molten Blast at range and save the longer melee sequence for the next stationary target.",
  ],
  "/builds/poe2-mercenary-high-velocity-boss-build": [
    "The armour break window is wasted",
    "Check both ammunition types before the next opening. Break armour, switch and fire one aimed shot. If the switch forces a reload while the boss moves, prepare the finishing ammunition earlier.",
  ],
  "/builds/poe2-ranger-lightning-bow-build": [
    "The rare walks away from the rods",
    "Place rods along the path back toward you. Compare standing still and moving sideways after the first shot. Keep the angle that makes the enemy spend longer near the rods.",
  ],
  "/builds/poe2-monk-ice-strike-build": [
    "Freeze ends before your follow-up",
    "Watch where the final hit leaves you. If the next attack requires a step, approach from the side on the next pack. Save longer follow-ups for enemies already within reach.",
  ],
  "/builds/poe2-monk-palm-leveling-build": [
    "You lose time hunting a finisher",
    "Pick a target at the edge of your normal route through the pack. If it dies early, continue the normal attack sequence. Track how often you turn back for one enemy in a full room.",
  ],
  "/builds/poe2-monk-siphoning-strike-build": [
    "The charge loop stalls on one enemy",
    "On a lone rare, check whether Shock is present before each Siphoning Strike. If it is missing, return to your Shock setup. Measure the delay between two successful cycles before adding another charge spender.",
  ],
  "/builds/poe2-sorceress-fireball-build": [
    "Casting the wall slows you down",
    "Fire a direct volley into a small group and use a wall for the next comparable group. If both die in one volley, save the wall for a longer fight and spend the extra time repositioning.",
  ],
  "/builds/poe2-sorceress-frostbolt-build": [
    "Your nova bursts outside the pack",
    "Track the leading projectile and trigger the follow-up earlier on the next cast. If fast enemies run past it, let them close the gap before launching another bolt.",
  ],
  "/builds/poe2-sorceress-cold-control-build": [
    "You run out of mana after the first freeze",
    "Keep the control cast and skip one damage cast during the freeze. Check whether the second pack still needs a flask. If it does, compare the cost of your most recent support change.",
  ],
  "/builds/poe2-huntress-bleed-spear-build": [
    "The follow-up is often too late",
    "Try Rake alone against small enemies. On a rare, check that the bleed is active before committing Blood Hunt. Judge both the opening and the follow-up together when comparing weapon swaps.",
  ],
  "/builds/poe2-huntress-spearfield-build": [
    "The field covers an empty patch",
    "Place the field at the choke point where two packs meet. Walk along one edge and count enemies that cross it. Against archers, try drawing them around cover first.",
  ],
  "/builds/poe2-huntress-mobility-spear-build": [
    "Your dash finishes inside the next group",
    "Choose a landing point on the outside of the current pack. Keep the second movement action available until you can see the next room. Measure time spent retreating after each engagement.",
  ],
  "/builds/poe2-druid-bear-slam-build": [
    "The boss moves between wind-up and impact",
    "Wait through the first part of the boss combo. Use a quick strike to check the remaining opening. Commit to a full slam only when the boss stays within the same landing area.",
  ],
  "/builds/poe2-druid-cold-hybrid-build": [
    "Both attacks want a different distance",
    "Mark a starting distance with a floor detail. Test the ranged opener and the quarterstaff follow-up separately from that position. If you spend the entire opening closing the gap, choose one for that phase.",
  ],
  "/builds/poe2-druid-elemental-hybrid-build": [
    "The target escapes your ground effect",
    "Place Volcano where the enemy will stop to attack. Circle the area before starting the melee sequence. If the enemy follows you out immediately, hold the ground effect for its next stationary phase.",
  ],
};
