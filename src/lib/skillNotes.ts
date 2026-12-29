import type { Skill } from "./content";
import type { SkillDetailV2Content } from "@/components/SkillDetailV2";
import { routes } from "./fieldGuides";

const notes: Record<string, { gear: string; test: string; limit: string; upgrade: string; related: string[] }> = {
  "galvanic-rounds": {
    gear: "Crossbow · Tier 5 · Formerly Galvanic Shards",
    test: "Fire into the front of a compact pack. Watch the lightning beams chain on contact and compare the result with a shot against an isolated enemy.",
    limit: "An isolated target gives the lightning beams fewer opportunities to chain. Bring a separate option for bosses.",
    upgrade: "If pairing with Voltaic Grenade, reload before the blast so you can spend its effect window firing.",
    related: ["voltaic-grenade", "rapid-shot", "high-velocity-rounds"]
  },
  "ice-shot": {
    gear: "Bow · Tier 5 · Level 14 · 28 Dexterity",
    test: "Shoot a foe at the front of a narrow passage. Move sideways and repeat against the same formation. Compare how many enemies stand inside the shard cone.",
    limit: "A lone boss gives the cone no back row to hit. Compare your direct hit against a dedicated single-target shot.",
    upgrade: "Compare bows by damage on the same target and check chill and freeze buildup separately. Keep Escape Shot available if enemies get inside your firing angle.",
    related: ["escape-shot", "rain-of-arrows", "freezing-salvo"]
  },
  "voltaic-grenade": {
    gear: "Crossbow · Tier 7 · Level 22 · 24 Strength and 24 Dexterity",
    test: "Aim just ahead of a slow pack. Wait for the bounce and explosion, then fire Galvanic Rounds into the affected enemies. Watch the Electrocution buildup rather than just the grenade hit.",
    limit: "If enemies leave before the fuse ends, additional grenade damage will not fix the miss. Lead moving targets or use the grenade during a stationary attack.",
    upgrade: "Compare the number of lightning hits you land during the effect. Check reload timing and available grenade charges before investing in a second grenade.",
    related: ["galvanic-rounds", "flash-grenade", "explosive-grenade"]
  },
  "spear-throw": {
    gear: "Spear · Level 1 · No mana cost for the throw",
    test: "Throw once with no Frenzy Charges, then repeat with a charge against a tight group. Watch the end of the projectile path for the explosion.",
    limit: "Repeated throws can spend charges intended for a different attack. Plan the order of skills before entering a boss arena.",
    upgrade: "Keep the spear equipped when comparing throws. Test the uncharged hit first so a single charged explosion does not distort the comparison.",
    related: ["spearfield", "disengage", "explosive-spear"]
  }
};

export function skillNotes(skill: Skill): SkillDetailV2Content | undefined {
  if (skill.slug === "bonestorm") {
    return {
      eyebrow: "Physical spell · Level 14 · 28 Intelligence",
      intro: "Bonestorm works without Power Charges. Channel for more spikes, spend charges for wider explosions, and release early if a boss starts moving.",
      reference: "https://poe2db.tw/us/Bonestorm",
      question: "How do you use Bonestorm without corpses?",
      directAnswer: "Start with a short volley after the boss attacks. Skip Profane Ritual until an enemy dies and leaves a corpse. The shrapnel also inflicts Impale, which benefits subsequent attack hits. Your next Bonestorm volley is a spell, so it cannot claim that extra attack damage.",
      whatItDoes: [
        "Channel time controls how many spikes you gather, up to 20 projectiles. Charges affect explosion size. Test these separately to see why one cast clears more enemies than another.",
        "After the first kill, use Profane Ritual on a corpse. Wait until the Power Charge appears before releasing into the next group."
      ],
      usefulWhen: [
        "Start a boss fight without corpses by firing short volleys during recovery animations. Extend the channel only when the boss stays put."
      ],
      mayNotFitWhen: [
        "Melee attackers keep interrupting the channel. Cast Bone Cage first and move sideways to open a clear firing lane."
      ],
      practicalPrinciples: [
        { title: "Try Rapid Casting I first", copy: "Use the same boss opening with and without the support. Watch how many spikes you can release before you have to dodge, then check how much mana remains. Keep the gem if the extra spikes land and you can still cast your defensive skill." },
        { title: "Test the release", copy: "Compare one long channel with two shorter casts over similar boss openings. Count spikes that actually reach the boss before it moves." },
        { title: "Check your mana", copy: "Cast speed changes the cost of Bonestorm. After a gear swap, check whether you have enough mana left for Bone Cage after a full volley." }
      ],
      commonMistakes: ["Waiting for a corpse in a fight with no adds.", "Choosing a weapon for its local attack damage when the main damage source is a spell."],
      relatedSkillSlugs: ["bone-cage", "profane-ritual"],
      relatedBuildReason: () => "Follow the Witch rotation for packs and bosses without corpses."
    };
  }
  const note = notes[skill.slug];
  const route = routes.find(r => r.skills[0] === skill.name);
  if (!note && !route) return;
  const info = route ? {
    gear: route.hero + " · " + route.style,
    test: route.pack, limit: route.mistake, upgrade: route.upgrades[0],
    related: route.skills.slice(1).map(x=>x.toLowerCase().replaceAll(" ", "-"))
  } : note;
  return {
    eyebrow: info.gear, directAnswer: route?.mechanic ?? skill.bestFor,
    whatItDoes: [route?.summary ?? info.test],
    usefulWhen: [route?.start ?? info.upgrade],
    mayNotFitWhen: [route?.mistake ?? info.limit],
    practicalPrinciples: [
      { title: "First comparison", copy: route?.pack ?? "Compare two groups in the same area with the same gear. Note whether your positioning changes the outcome." },
      { title: "Gear check", copy: route?.upgrades[0] ?? info.gear }
    ],
    commonMistakes: [route?.boss ?? (skill.slug === "galvanic-rounds" ? "Older guides may call this Galvanic Shards. Look for Galvanic Rounds in the cutting menu." : skill.decisionRule)],
    relatedSkillSlugs: info.related,
    relatedBuildReason: playstyle => `Compare how this ${playstyle.toLowerCase()} setup handles packs and bosses.`
  };
}
