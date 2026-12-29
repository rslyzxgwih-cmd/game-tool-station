// Each entry pairs a repeatable in-game check with a decision the player can make.
export const fieldTests: Partial<Record<string, readonly [setup: string, observation: string]>> = {
  "arc": [
    "Cast into the middle of a close group, then try the same cast against an isolated rare.",
    "If nearby enemies fall quickly but the rare survives several casts, pair Arc with a dedicated single-target option."
  ],
  "armour-breaker": [
    "Count how many strikes it takes to break armour on a rare. Follow with your physical attack while the target is still in reach. Repeat on a similar enemy using only your main attack.",
    "Compare the full sequence, including the opening strikes. If the rare retreats before the follow-up lands, wait for a longer opening. Skip the setup on packs that already die in fewer hits than the break takes."
  ],
  "armour-piercing-rounds": [
    "Watch the armour indicator as you fire a burst, then switch ammunition at the break.",
    "Count the reload and swap time when comparing this sequence with firing your damage rounds alone."
  ],
  "artillery-ballista": [
    "Place the ballista to one side of a doorway and retreat through it.",
    "Check whether it can keep firing while you dodge. Move the placement closer to the doorway if a wall blocks its shots."
  ],
  "blood-hunt": [
    "Apply a bleed with your spear before using Blood Hunt. Compare with opening on a fresh enemy.",
    "Include the time spent applying bleed when judging the payoff on a rare."
  ],
  "bone-cage": [
    "Let the first melee enemy approach, cast Bone Cage and move to one side. Try one short volley of your main spell before the enemy closes the gap. Repeat near cover against a mixed pack.",
    "If the cast is safe against melee enemies but interrupted near archers, move behind cover before casting. For a channelled spell, shorten the first volley until you can release and dodge consistently."
  ],
  "boneshatter": [
    "Watch for the heavy stun readiness indicator before committing to the mace swing.",
    "Compare a primed enemy in a crowd with an isolated target. Count how many nearby enemies the impact clears."
  ],
  "charged-staff": [
    "Track how long it takes to build charges from a fresh encounter before activating the staff buff.",
    "If the buff regularly expires between packs, measure uptime during a boss fight separately."
  ],
  "contagion": [
    "Mark the weakest enemy near the middle of a group and focus damage on that enemy first.",
    "Watch which enemies are in range when it dies. A distant first kill can leave the next group untouched."
  ],
  "cross-slash": [
    "Approach a tight pack from the side in your shapeshift setup and aim the slashes through its centre.",
    "Check which enemies remain behind you after the attack before committing to a second pass."
  ],
  "cull-the-weak": [
    "Track how often you can finish a weakened enemy with the spear while another target is within reach.",
    "If you spend longer hunting for a finisher than attacking, reserve it for dense packs."
  ],
  "dark-effigy": [
    "Apply your chaos damage over time before placing the effigy near a durable enemy.",
    "Circle the target and watch for continued fire. Check the damage effect and range if the effigy goes idle."
  ],
  "detonate-dead": [
    "Pick a pack with one fragile enemy near the middle. Use a separate opener to kill that enemy and target the corpse while the pack is still close. Repeat with a corpse at the edge.",
    "If the first blast reaches too few enemies, change where you secure the first kill. For a boss without adds, test the opening ten seconds using your backup skill alone before relying on corpses."
  ],
  "devour": [
    "Check what you gain from a corpse after the first kill in a pack.",
    "Try entering a fresh boss arena and identify what you can use before any corpses appear."
  ],
  "disengage": [
    "Face the enemy with open ground behind you and disengage after a short spear combo.",
    "Check where you land before following up. In a corridor, turn so the retreat runs along the open lane."
  ],
  "earthquake": [
    "Place the first quake where the pack will stop, then move around the impact area.",
    "Count the enemies still inside when the delayed hit lands. Fast pursuers may need a tighter turn."
  ],
  "electrocuting-arrow": [
    "Pick a durable enemy and count how many follow-up attacks you need before it stops moving.",
    "If the target dies before the control effect starts, save the arrow for a tougher enemy."
  ],
  "elemental-weakness": [
    "Time a rare enemy fight using your usual elemental spell. On the next comparable rare, place the curse ahead of the target and wait for the curse to take effect before committing your strongest cast.",
    "Include the delay and the time spent casting the curse. If the enemy walks out too early, try casting as it stops to attack. Keep the curse for encounters where it saves more time than it costs."
  ],
  "ember-fusillade": [
    "Prepare your embers during a safe opening and watch where the target moves before the volley flies.",
    "Try a shorter setup against mobile enemies if a full volley keeps missing."
  ],
  "enfeeble": [
    "Apply the curse to the group that usually forces you to retreat.",
    "Count interruptions and flask uses across similar pulls. Keep your equipment fixed during the comparison."
  ],
  "escape-shot": [
    "Line up a retreat before a melee pack reaches bow range, then fire and check your landing spot.",
    "Leave room for the next shot. Backing into a corner can cost the distance you just gained."
  ],
  "essence-drain": [
    "Land one projectile on a rare and circle it while watching the damage effect.",
    "Refresh when the effect runs out and compare how much time you can spend moving between casts."
  ],
  "explosive-grenade": [
    "Throw at the point where approaching enemies will meet, then move sideways until the explosion.",
    "If the first group runs past the blast, aim closer to your own retreat path on the next throw."
  ],
  "explosive-shot": [
    "Fire into the front of a tight group and compare the splash with a shot aimed at a rear target.",
    "If only the first enemy takes meaningful damage, change the firing angle before changing ammunition."
  ],
  "explosive-spear": [
    "Throw at the middle of a group as it gathers around a doorway.",
    "Watch how many enemies stay near the impact until the explosion. Use a quicker attack on scattered stragglers."
  ],
  "falling-thunder": [
    "Try the quarterstaff attack once with charges available and once with none.",
    "Compare coverage down a lane and include the time needed to rebuild charges between attacks."
  ],
  "fangs-of-frost": [
    "Start your spear sequence at the edge of melee range and watch the cold buildup on one durable enemy.",
    "If you have to step away before control takes effect, try a shorter attack window."
  ],
  "fireball": [
    "Aim the projectile at a front enemy with several others close behind it.",
    "Check how many neighbours the impact catches. Move sideways to line up the next group."
  ],
  "flame-wall": [
    "Place the wall across your firing lane and send a projectile through it.",
    "Repeat with the same projectile beside the wall. Compare the extra setup time as well as the hit."
  ],
  "flash-grenade": [
    "Throw the grenade as enemies start closing in, then attempt a full reload.",
    "If the opening ends before the reload finishes, throw earlier or back away first."
  ],
  "fragmentation-rounds": [
    "Fire at the same type of pack from close range and from the edge of the screen.",
    "Compare survivors per reload. Choose the closest range at which you can still finish the reload safely."
  ],
  "freezing-salvo": [
    "Save a prepared volley for a rare and watch how many projectiles hit before it moves.",
    "Compare that opening burst with the next volley available immediately afterwards."
  ],
  "frost-bomb": [
    "Place the bomb under an enemy that has just stopped to attack.",
    "Check whether the enemy stays in the area until detonation before committing your next cold spell."
  ],
  "frost-darts": [
    "Fire at an unchilled enemy, then repeat against a chilled or frozen one. Keep the distance the same. Look for ice chunks falling near the point of impact.",
    "Separate the initial hit from the falling ice. If a fast enemy moves clear, cast as it stops to attack. A Cold Infusion can also change the darts into delayed explosions, so check your infusion state before comparing two volleys."
  ],
  "frostbolt": [
    "Send the slow projectile down a corridor, then try crossing an open room at an angle.",
    "Look for enemies stepping out of its path. Aim along their movement when possible."
  ],
  "frozen-locus": [
    "Place the locus near approaching melee enemies with room for your retreat.",
    "Watch where the enemies stand when the ice breaks before choosing the next placement."
  ],
  "furious-slam": [
    "Use a short opening in bear form to land a single slam on a clustered pack.",
    "Check whether you can move out of the next enemy strike before attempting consecutive slams."
  ],
  "fury-of-the-mountain": [
    "Try the bear attack during a long boss recovery, then compare with your ordinary slam sequence.",
    "Count completed hits before you have to dodge and note what resources remain for the next opening."
  ],
  "gas-arrow": [
    "Shoot the ground ahead of a pack and lead enemies along the cloud.",
    "Measure how long enemies stay inside. A second arrow at the exit can be more useful than one in the same spot."
  ],
  "gas-grenade": [
    "Drop the cloud across a narrow route, reload and back away along that route.",
    "Watch whether pursuers leave the gas during the reload. Move the next throw farther ahead if they do."
  ],
  "glacial-bolt": [
    "Fire across the route of an advancing group and keep an escape lane open.",
    "Check whether the ice formation also blocks your next shot or your retreat."
  ],
  "glacial-cascade": [
    "Try the quarterstaff wave at close range and again with the target near the end of its path.",
    "Use the impact position that catches the rare consistently, even when it steps back."
  ],
  "high-velocity-rounds": [
    "Break armour on a rare before firing the round and compare with an immediate shot.",
    "Include the opening burst and reload in the comparison. Save the setup for fights long enough to benefit."
  ],
  "ice-shards": [
    "Fire a burst into a narrow pack and reload while moving back.",
    "If enemies reach you between bursts, shorten the firing window and check how much control remains."
  ],
  "ice-strike": [
    "Follow one melee enemy through a short strike sequence and watch its freeze buildup.",
    "If switching targets repeatedly leaves several enemies partly chilled, focus the nearest threat first."
  ],
  "incendiary-shot": [
    "Line up two enemies in a corridor and aim at the closer one. Repeat from the side so the enemies no longer overlap. Use one shot each time.",
    "Look behind the final target for the cone of damage. If the second enemy escapes it, try changing your firing angle before reloading. On an isolated rare, watch how much Life the Ignite removes during a reload."
  ],
  "infernal-cry": [
    "Use the cry within reach of a dense pack and follow with your usual melee opener.",
    "Count how many enemies remain after that first attack. Skip the cry when the opener already clears them."
  ],
  "killing-palm": [
    "Finish a weakened enemy with the palm and check your charge display before the next attack.",
    "Keep a second way to start your sequence against a boss without weaker targets."
  ],
  "lightning-arrow": [
    "Shoot the centre of a group, then repeat against an isolated enemy with the same bow.",
    "If the lone enemy takes much longer, keep a separate bow attack for the end of the fight."
  ],
  "lightning-rod": [
    "Plant a rod at the feet of a stationary target before firing your lightning arrows.",
    "Count how many attacks benefit before the enemy moves. Reposition the rod only when the target settles again."
  ],
  "lightning-spear": [
    "Open from spear throwing range and aim at a cluster with a clear line to the first enemy.",
    "Check how many targets behind it take damage before you close into melee."
  ],
  "living-bomb": [
    "Mark an enemy near the centre of a pack before the group spreads.",
    "Watch where the enemy stands when the explosion occurs. Pick a slower target if it runs out of the group."
  ],
  "lunar-assault": [
    "Approach a pack in wolf form from the edge and track where the attack leaves you.",
    "If you land surrounded, target an outside enemy and keep the route back clear."
  ],
  "molten-blast": [
    "Stand just outside melee range and aim along a narrow approach. Repeat from the side with the same weapon. Count which enemies are hit and how many survivors force you to turn.",
    "A lane that clears cleanly can still leave gaps around a moving rare. Try a closer angle on one durable target. If stepping forward costs a dodge every cast, keep the safer distance and use this attack for packs."
  ],
  "orb-of-storms": [
    "Place the orb where you can keep casting lightning spells while circling a rare.",
    "Watch the orb while moving. Relocate only after the fight has moved beyond its reach."
  ],
  "permafrost-bolts": [
    "Fire until the first enemy freezes and check how much ammunition is left.",
    "Plan your follow-up around that remaining ammunition, especially if a reload would consume the opening."
  ],
  "poisonburst-arrow": [
    "Shoot one enemy in a tight group and move while the poison deals damage.",
    "Check which neighbours are still healthy before spending another arrow on the original target."
  ],
  "primal-strikes": [
    "Try a short sequence of spear strikes against a rare, then repeat with a longer opening.",
    "Count how many strikes actually connect before a dodge interrupts the sequence."
  ],
  "raise-spectre": [
    "Take the same spectre through an open area and a narrow doorway.",
    "Watch travel time and target access. A strong attack contributes little while the minion is stuck behind you."
  ],
  "raise-zombie": [
    "Raise zombies from the first available corpses and track how many reach the next encounter.",
    "If replacements consume every corpse, decide which other corpse skill you can afford to delay."
  ],
  "rake": [
    "Apply a spear bleed and step away while watching the enemy health bar.",
    "Compare that single pass with staying in melee for a second attack, including the risk of taking a hit."
  ],
  "rapid-assault": [
    "Start the spear sequence after a rare finishes a large attack.",
    "Count how many thrusts land before it moves. Try a shorter commitment against enemies that turn quickly."
  ],
  "resonating-shield": [
    "Hold the shield attack as enemies approach from the front and track your resources.",
    "Stop before you lose the ability to reposition. Repeat against enemies approaching from multiple directions."
  ],
  "rolling-magma": [
    "Aim the first bounce just in front of a pack so later impacts travel through the back row. With a Talisman equipped, try landing a bounce on a Volcano to trigger it.",
    "Compare a throw along the pack with one across it. Count distinct impacts near the target before swapping between Multishot I and Heavy Projectiles I."
  ],
  "rolling-slam": [
    "Line up the slam with a path through the edge of the pack.",
    "Check the position of the second impact. Start farther back if you consistently travel past the target."
  ],
  "shockwave-totem": [
    "Put the totem beside the point where enemies stop to attack and circle that point.",
    "Count pulses that hit while you move. Replace the totem when the fight moves away from its area."
  ],
  "siphoning-strike": [
    "Check for shock on a durable enemy before using the quarterstaff strike.",
    "Watch your charges immediately afterwards. If you are waiting on shock, test your setup attack separately."
  ],
  "skeletal-arsonist": [
    "Let your front line hold a group while the arsonists attack from behind.",
    "Check where the projectiles land when the front line moves. Keep packs together before committing more minions."
  ],
  "skeletal-sniper": [
    "Move through a doorway and watch how long the snipers take to find a firing angle.",
    "Step back into the open if most of the fight passes before the first shot."
  ],
  "snipe": [
    "Begin aiming just after a boss commits to a long animation.",
    "Record missed releases as well as strong hits. Use a faster shot if the target moves before most releases."
  ],
  "spark": [
    "Cast down a narrow passage and repeat in an open area with the same number of casts.",
    "Compare survivors at the edge of each pack to see how much the terrain affects your clear."
  ],
  "spearfield": [
    "Place the field across the path enemies must take to reach you.",
    "Walk along its edge and watch for enemies that bypass it before placing another field."
  ],
  "staggering-palm": [
    "Watch for a heavy stun opening on a weaker enemy before using the palm.",
    "Check how much of the resulting attack window you can use against the next enemy."
  ],
  "storm-lance": [
    "Place the lance where a rare stops to attack. Count the lightning hits before it moves. Repeat while the same type of enemy is chasing you, aiming just ahead of its path.",
    "If most hits land behind the target, wait for the next attack animation or lead the enemy back across the impact point. Check whether that detour costs more time than a direct spear attack."
  ],
  "tempest-bell": [
    "Place the bell beside a stationary enemy and angle your strikes through the bell toward it.",
    "Watch for shockwaves with each strike. Change the angle if the enemy takes hits but the bell stays quiet."
  ],
  "tempest-flurry": [
    "Try a short flurry on a stationary target and compare with a full sequence against a moving enemy.",
    "Count connected strikes before the next dodge. Stop early if the final swings keep missing."
  ],
  "temporal-chains": [
    "Curse the leading enemies in a chase before turning to cast.",
    "Check whether the extra distance lets you finish a cast or reload safely before they catch up."
  ],
  "thunderstorm": [
    "Place the storm where enemies stop to attack and move around that area.",
    "Count strikes that land before they leave. Save the next storm until the pack settles."
  ],
  "twister": [
    "Send a twister along a line of approaching enemies, then try a sideways throw.",
    "Track which angle leaves fewer enemies untouched when the group spreads."
  ],
  "unearth": [
    "Use the first fallen enemies as the starting point for your next cast.",
    "Check how many summoned allies actually reach the next pack before spending time on another cast."
  ],
  "vaulting-impact": [
    "Aim the quarterstaff leap at the near edge of a group with a clear path out.",
    "Check the landing area before jumping again. A hit in the centre can leave no room to retreat."
  ],
  "vine-arrow": [
    "Place vines in front of a pursuing group and retreat toward open ground.",
    "Check which enemies remain within reach of the plants before placing a second patch."
  ],
  "volcano": [
    "Cast beneath a stationary group and compare the eruption with a second attempt using a slam on the volcano.",
    "Count how many eruptions reach enemies and include the time spent setting up the slam."
  ],
  "vulnerability": [
    "Curse a durable target before repeating the same physical hit sequence.",
    "Compare time to kill with and without the curse. Keep weapon and attack speed unchanged."
  ],
  "whirling-slash": [
    "Sweep through the edge of a pack and check which enemies remain behind you.",
    "Turn toward the surviving group before the next pass to avoid circling empty ground."
  ],
  "whirlwind": [
    "Trace a short path along a pack and compare it with a wide circle around the same type of enemies.",
    "Count how often you lose contact during turns. Shorten the path if the outer arc misses."
  ],
  "wind-blast": [
    "Use the quarterstaff blast when the front rank closes in and follow with one ranged attack.",
    "Check whether the new distance gives you time to finish that attack before enemies return."
  ],
  "wing-blast": [
    "Face a wide group in shapeshift form and try the blast from two different distances.",
    "Compare how many enemies at the edges are hit and whether you still have room to move."
  ]
};
