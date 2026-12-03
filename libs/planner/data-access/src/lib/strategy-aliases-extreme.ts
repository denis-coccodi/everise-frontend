import type { StrategyAlias } from './fight-strategy.model';

// The Extreme fights' aliases (strategy-aliases.ts).
export const EXTREME_ALIASES: Record<string, StrategyAlias[]> = {
  // Valigarmanda (Extreme): most match by name; the partner tells, from
  // cactbot's timeline and triggers (its notes name the punishments) and
  // wtfdig's phases.
  ex1: [
    { attacks: ['Slithering Strike'], mechanic: 'Setup / Partners (Out)' },
    { attacks: ['Susurrant Breath'], mechanic: 'Setup / Partners (Cone)' },
    { attacks: ['Strangling Coil'], mechanic: 'Setup / Partners (Donut)' },
    { attacks: ['Spikesicle', 'Sphere Shatter'], mechanic: 'Spikesicle / Dodge', uses: [1] },
    { attacks: ['Calamitous Echo'], mechanic: 'Adds / Calamitous Cry' },
    { attacks: ['Ruinfall'], mechanic: 'Thunder Phase / Knockback Tower' },
    // Mountain Fire's tank tower left unsoaked: it explodes on the party and
    // leaves a burn (the community wiki's guide; the wipes' deaths come then).
    { attacks: ['Unmitigated Explosion', 'Burns'], mechanic: 'Fire Phase / Mountain Fire' },
  ],
  // Zoraal Ja (Extreme): from cactbot's timeline and triggers (its notes name
  // the punishments) and wtfdig's phases.
  ex2: [
    { attacks: ['Forward Edge'], mechanic: 'Phase 1 / Forward Half' },
    { attacks: ['Backward Edge'], mechanic: 'Phase 1 / Backward Half' },
    {
      attacks: ['Vollok', 'Sync', 'Half Full', 'Blade Warp'],
      mechanic: 'Phase 1: Platform / Vollok + Sync + Half Full',
    },
    { attacks: ['Fiery Edge', 'Stormy Edge'], mechanic: 'Phase 1: Platform / Greater Gateway' },
    {
      attacks: ['Projection of Triumph', 'Siege of Vollok', 'Walls of Vollok'],
      mechanic: 'Phase 2: Triumph / Projection of Triumph',
    },
    { attacks: ['Projection of Turmoil', 'Might of Vollok'], mechanic: 'Projection of Turmoil / Setup' },
    { attacks: ["Duty's Edge"], mechanic: 'Phase 2: Platform / Sync + Pyramids' },
    { attacks: ['Bitter Whirlwind', 'Aero III'], mechanic: 'Phase 2: Platform / Half + Tornado' },
    { attacks: ['Half Circuit'], mechanic: 'Phase 3 / Triumph + Half Circuit' },
  ],
  // Queen Eternal (Extreme): from cactbot's timeline and triggers (its notes
  // name the punishments) and wtfdig's phases.
  ex3: [
    { attacks: ['Wind of Change'], mechanic: 'Wind Phase / Knockback' },
    { attacks: ['Aeroquell'], mechanic: 'Wind Phase / Laws of Wind' },
    // Missing Link: the chain, hurting until it's stretched apart.
    { attacks: ['World Shatter', 'Missing Link'], mechanic: 'Wind Phase / Chain Debuff' },
    { attacks: ['Burst', 'Big Burst'], mechanic: 'Earth Phase / Towers' },
    { attacks: ['Gravity Pillar', 'Gravity Ray'], mechanic: 'Earth Phase / Gravitational Empire' },
    { attacks: ['Meteor Impact'], mechanic: 'Meteors / 1st Meteors' },
    { attacks: ['Coronation', 'Atomic Ray', 'Ruthless Regalia'], mechanic: 'Coronation / Resolution' },
    { attacks: ['Absolute Authority'], mechanic: 'Absolute Authority (Cheese) / Bait Path' },
    // Drear Rising: a shared line and tethered AoEs to stretch (the community wiki).
    { attacks: ['Drear Rising'], mechanic: 'Ice Phase / Stretch Tethers' },
    // Deep Freeze: standing still under Laws of Ice.
    { attacks: ['Deep Freeze', 'Laws of Ice'], mechanic: 'Ice Phase / Laws of Ice' },
    { attacks: ['Ice Dart'], mechanic: 'Ice Phase / Icicles (Fixed bridge)' },
    { attacks: ['Raised Tribute', 'Rush'], mechanic: 'Tethers (MTTT) / 1st Tethers (Melees)' },
  ],
  // Zelenia (Extreme): from cactbot's timeline and triggers (its notes name
  // the punishments) and wtfdig's phases; Escelons' Fall by which time it
  // came: each run of four sets counts as two uses (8 s apart, useOf), on
  // five wipes 1-2 and 3-4.
  ex4: [
    { attacks: ["Escelons' Fall"], mechanic: "Escelons' Fall 1 (Witch Hunt) / Witch Hunt", uses: [1, 2] },
    { attacks: ["Escelons' Fall"], mechanic: "Escelons' Fall 2 / Witch Hunt", uses: [3, 4] },
    { attacks: ['Alexandrian Banish II'], mechanic: "Escelons' Fall 2 / Donut + Stacks" },
    { attacks: ['Bud of Valor', 'Emblazon'], mechanic: 'Bloom 3 / Towers' },
    // The towers' Explosion is its 5th time (the opening towers and the adds'
    // come first); a tower left unsoaked or connected hits everyone.
    { attacks: ['Explosion'], mechanic: 'Bloom 3 / Towers', uses: [5] },
    { attacks: ['Unmitigated Explosion'], mechanic: 'Bloom 3 / Towers', uses: [1] },
    // Banish III: the stack shared on the rose tiles' empty slices.
    { attacks: ['Alexandrian Banish III'], mechanic: 'Bloom 4 / Thorns' },
    // Its 2nd time (of 3, minutes apart): a point-blank AoE on every player as
    // the 4th Bloom's roses (Emblazon) land, where each stands to drop theirs.
    { attacks: ['Alexandrian Thunder III'], mechanic: 'Bloom 4 / Roses', uses: [2] },
    { attacks: ['Encircling Thorns'], mechanic: 'Bloom 4 / Thorns' },
    { attacks: ['Holy Hazard', 'Valorous Ascension'], mechanic: 'Bloom 6 / Towers' },
  ],
  // Necron (Extreme): from cactbot's timeline and triggers (its notes name the
  // punishments) and wtfdig's phases: Electrify and Spreading Fear are towers'
  // failures.
  ex5: [
    { attacks: ['Blue Shockwave'], mechanic: 'Blue Shockwave / Tankbusters' },
    { attacks: ['Fear of Death'], mechanic: 'Fear of Death / Spreads' },
    { attacks: ['Choking Grasp'], mechanic: 'Fear of Death / Baits' },
    { attacks: ['Memento Mori', 'Smite of Gloom'], mechanic: 'Memento Mori / Spreads' },
    {
      attacks: ['Soul Reaping', 'Twofold Blight', 'Fourfold Blight', 'Aetherblight', 'Shockwave'],
      mechanic: 'Soul Reaping / Out/Sides',
    },
    { attacks: ["The End's Embrace"], mechanic: "End's Embrace 1 / Puddles + Baits", uses: [1] },
    { attacks: ["The End's Embrace"], mechanic: "End's Embrace 2 / EE2 Baits", uses: [2, 3] },
    { attacks: ['Specter of Death'], mechanic: "End's Embrace 2 / Specter of Death" },
    { attacks: ['Grand Cross', 'Shock', 'Neutron Ring'], mechanic: 'Grand Cross / Baits' },
    { attacks: ['Electrify'], mechanic: 'Grand Cross / First Towers' },
    {
      attacks: ['Relentless Reaping', 'Crop Rotation', 'The Second Season', 'The Fourth Season'],
      mechanic: 'Relentless Reaping / Out/Sides',
    },
    { attacks: ['Circle of Lives'], mechanic: 'Circle of Lives 1 / Donuts 1/2', uses: [1] },
    { attacks: ['Circle of Lives'], mechanic: 'Circle of Lives 2 / Donut 1/3', uses: [2, 3] },
    { attacks: ['Mass Macabre', 'Macabre Mark', 'Spreading Fear'], mechanic: 'Mass Macabre (MM2) / 4-person Towers' },
    { attacks: ['Necrotic Pulse', 'Chilling Fingers'], mechanic: 'Domain Expansion / Adds' },
  ],
  // Guardian Arkveld (Extreme): from cactbot's timeline and triggers (its
  // notes name the punishments) and wtfdig's phases.
  ex6: [
    { attacks: ['Roar'], mechanic: 'Roar (Raidwide) / Telegraph' },
    { attacks: ['Chainblade Blow'], mechanic: 'Chainblade Blow (Side to Side) / Dodge' },
    { attacks: ["Wyvern's Siegeflight", 'Dragonspark'], mechanic: "Wyvern's Siegeflight (Red or White) / Red" },
    { attacks: ['Guardian Siegeflight', 'White Flash'], mechanic: "Wyvern's Siegeflight (Red or White) / White" },
    { attacks: ['Rush'], mechanic: 'Rush (Devour) / Donuts' },
    { attacks: ["Wyvern's Ouroblade", 'Wild Energy'], mechanic: 'Half Room + Spread / Spreads' },
    { attacks: ['Steeltail Thrust', 'Chainblade Charge'], mechanic: 'Tail + Stack / Stack' },
    { attacks: ['Aetheric Resonance', 'Guardian Resonance'], mechanic: 'Towers / Towers' },
    // Comes a second after the towers and hits nobody in a kill: their
    // punishment.
    { attacks: ['Greater Resonance'], mechanic: 'Towers / Towers' },
    { attacks: ["Wyvern's Radiance"], mechanic: 'Exas + Spreads / Exaflares' },
    { attacks: ['Clamorous Chase'], mechanic: 'Limit Cut / 1 To 4' },
    { attacks: ["Wyvern's Vengeance"], mechanic: 'Exalines / Exalines (Middle to Edge)' },
  ],
  // Doomtrain (Extreme): from cactbot's timeline and triggers (its notes name
  // the punishments) and wtfdig's phases.
  ex7: [
    {
      attacks: ["Dead Man's Overdraught", 'Plasma', 'Hyperexplosive Plasma', 'Plasma Beam'],
      mechanic: 'Car 1 / Overdraught',
    },
    { attacks: ["Dead Man's Express", 'Unlimited Express'], mechanic: 'Car 1 / Express' },
    { attacks: ["Dead Man's Windpipe", "Dead Man's Blastpipe"], mechanic: 'Car 1 / Windpipe' },
    { attacks: ['Turret Crossing', 'Electray', 'Lightning Burst'], mechanic: 'Car 2 / Overview' },
    { attacks: ['Runaway Train'], mechanic: 'Runaway Train / Doom Train (Stack/Spread)' },
    { attacks: ['Aetherial Ray'], mechanic: 'Runaway Train / Ghost Train (TB)' },
    { attacks: ['Aetherochar'], mechanic: 'Runaway Train / Stacks' },
    { attacks: ['Aetherosote'], mechanic: 'Runaway Train / Spreads' },
    { attacks: ['Shockwave', 'Derailment Siege', 'Derail'], mechanic: 'Runaway Train / Tower + Derail' },
    { attacks: ['Third Rail'], mechanic: 'Car 4 / Twisters' },
    { attacks: ['Thunderous Breath', 'Headlight'], mechanic: 'Car 4 / High/Low' },
    {
      attacks: ['Arcane Revelation', 'Hail of Thunder', 'Hyperconductive Plasma'],
      mechanic: 'Arcane Revelation / Diamond',
      uses: [1],
    },
    { attacks: ['Arcane Revelation'], mechanic: 'Car 6 / Arcane Revelation 2 (East/West)', uses: [2, 3] },
    { attacks: ['Psychokinesis', 'Plummet'], mechanic: 'Car 5 / 5x AOE (Big Spread)' },
  ],
  // Enuo (Extreme), checked on the user's logs: the orbs popped in Gaze of
  // the Void, the tanks' big ones included, and Big Burst for one popped
  // wrong; the intermission's towers (wtfdig's First and Second Towers, 3:04
  // and 3:35).
  ex8: [
    { attacks: ['Burst', 'Violent Burst', 'Big Burst'], mechanic: 'Orb Pops' },
    { attacks: ['Empty Shadow', 'Voidal Turbulence'], mechanic: 'Towers' },
    // The void orbs' line AoEs at the healers, the tanks in front: Return to
    // Nothing (two orbs, a light party behind each tank), Great Return to
    // Nothing (one, both tanks in front).
    { attacks: ['Return to Nothing', 'Great Return to Nothing'], mechanic: 'Tethers/Wild Charge' },
    // The intermission's adds: their Self-Destruct and their buff (Enhanced
    // Vitality III) when left alive (the wipes' deaths come then).
    { attacks: ['Self-Destruct', 'Enhanced Vitality III'], mechanic: 'Intermission / Adds' },
    // The Protective Shadow add's tank cleave (cactbot: tankCleave).
    { attacks: ['Weight of Nothing'], mechanic: 'Intermission / Adds' },
  ],
};
