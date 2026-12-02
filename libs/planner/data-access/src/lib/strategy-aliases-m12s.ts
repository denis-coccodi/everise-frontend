import type { StrategyAlias } from './fight-strategy.model';

// Lindwurm (M12S), both halves in one wtfdig fight: FFLogs' encounter 104
// (Grotesquerie, Slaughtershed) and 105 (Replication, Superchain, Idyllic
// Dream). From cactbot's timeline and triggers, wtfdig's phases and the
// casts of wipes (a death's use counts the attack's casts as useOf does:
// Heavy Slam and Mana Burst come 7 times in the second half). Unmitigated
// Explosion (a tower left unsoaked), Hemorrhagic Projection and Dramatic
// Lysis are in both halves, so their aliases name the encounter.
export const M12S_ALIASES: StrategyAlias[] = [
  // The first half (104).
  { attacks: ['Mortal Slayer'], mechanic: 'Mortal Slayer / Conga Prio' },
  // Act 1: the blobs' cleaves (Hemorrhagic Projection), the spreads (Dramatic
  // Lysis) and the stack (Fourth-wall Fusion) by debuff; then the tank busters.
  {
    attacks: ['Hemorrhagic Projection', 'Dramatic Lysis', 'Fourth-wall Fusion'],
    mechanic: 'Grotesquerie: Act 1 / Debuffs + Starting',
    uses: [1],
    encounters: [104],
  },
  { attacks: ['Visceral Burst'], mechanic: 'Grotesquerie: Act 1 / Stack + TB' },
  // Act 2: chains broken (Dramatic Lysis), the blob and chain towers (Roiling
  // Mass; one left unsoaked explodes), the snake's Constrictor at its end.
  { attacks: ['Dramatic Lysis'], mechanic: 'Grotesquerie: Act 2 (Glooper) / Debuffs', uses: [2, 3], encounters: [104] },
  {
    attacks: ['Roiling Mass', 'Constrictor', 'Unmitigated Explosion'],
    mechanic: 'Grotesquerie: Act 2 (Glooper) / Debuffs',
    encounters: [104],
  },
  // Curtain Call: the spreads (Cell Shedding with Dramatic Lysis), then the
  // chains broken.
  { attacks: ['Cell Shedding'], mechanic: 'Grotesquerie: Curtain Call / Cardinal Spreads' },
  {
    attacks: ['Dramatic Lysis'],
    mechanic: 'Grotesquerie: Curtain Call / Cardinal Spreads',
    uses: [5],
    encounters: [104],
  },
  {
    attacks: ['Dramatic Lysis'],
    mechanic: 'Grotesquerie: Curtain Call / Chain Break',
    uses: [6, 7],
    encounters: [104],
  },
  // The second half (105). Replication 1: dark debuffs take the paired fire
  // hits (Top-Tier Slam), fire and no debuff the solo dark ones (Mighty Magic).
  { attacks: ['Top-Tier Slam', 'Top-tier Slam'], mechanic: 'Replication 1 / Dark Debuff' },
  { attacks: ['Mighty Magic'], mechanic: 'Replication 1 / Fire/No Debuff' },
  // Replication 2: the players' tethers (1st), then the clones' reenactment
  // (2nd and 3rd).
  { attacks: ['Mana Burst'], mechanic: 'Replication 2 Details / Player Defamations', uses: [1] },
  { attacks: ['Heavy Slam'], mechanic: 'Replication 2 Details / Player Stacks', uses: [1] },
  {
    attacks: ['Hemorrhagic Projection'],
    mechanic: 'Replication 2 Details / Player Cleaves',
    uses: [1],
    encounters: [105],
  },
  {
    attacks: ['Mana Burst', 'Hemorrhagic Projection'],
    mechanic: 'Replication 2 Details / Clone First Defam + Cleave',
    uses: [2],
    encounters: [105],
  },
  { attacks: ['Heavy Slam'], mechanic: 'Replication 2 Details / Clone Stacks', uses: [2, 3] },
  { attacks: ['Mana Burst'], mechanic: 'Replication 2 Details / Clone Second Defam + Cleave', uses: [3] },
  // Superchain: the objects popped (Bloody Burst), then Blood Wakening's dodges.
  { attacks: ['Bloody Burst'], mechanic: 'Superchain / Beta Debuffs' },
  {
    attacks: ["Lindwurm's Water III", "Lindwurm's Aero III", 'Straightforward Thunder II', 'Sideways Fire II'],
    mechanic: 'Superchain / Dodges',
  },
  // Idyllic Dream: the first stacks and defamations (4th and 5th), the
  // towers' elements (a tower left unsoaked explodes), the black holes' two
  // sets (6th, 7th).
  {
    attacks: ['Heavy Slam', 'Mana Burst'],
    mechanic: 'Idyllic Dream - Clones and Tethers II / Defamations/Stacks',
    uses: [4, 5],
  },
  {
    attacks: [
      "Lindwurm's Stone III",
      "Lindwurm's Thunder II",
      "Lindwurm's Glare",
      "Lindwurm's Dark II",
      'Pyretic Wurm',
    ],
    mechanic: 'Idyllic Dream - Platforms and Towers II / Elements',
  },
  {
    attacks: ['Unmitigated Explosion'],
    mechanic: 'Idyllic Dream - Platforms and Towers II / Elements',
    encounters: [105],
  },
  {
    attacks: ['Heavy Slam', 'Mana Burst'],
    mechanic: 'Idyllic Dream - Black Holes and Revelations / 1st Defamations/Stacks',
    uses: [6],
  },
  {
    attacks: ['Heavy Slam', 'Mana Burst'],
    mechanic: 'Idyllic Dream - Black Holes and Revelations / 2nd Defamations/Stacks',
    uses: [7],
  },
];
