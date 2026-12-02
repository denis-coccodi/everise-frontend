import type { StrategyAlias } from './fight-strategy.model';

// The log's attacks wtfdig names otherwise, by fight (wtfdig's key): which
// mechanic of its strategies each belongs to. Checked by hand against real
// logs, cactbot's timeline and triggers of the fight and the guides;
// matching by name does the rest (deathGuide). A mechanic is "Phase /
// Mechanic" (names repeat across phases) or a name alone, and may list
// others to try in order (strategies that name it otherwise); `uses` keeps
// an alias to some times of the attack in the pull (the 1st, the 2nd...),
// for an attack that belongs to different mechanics over the fight.
export const STRATEGY_ALIASES: Record<string, StrategyAlias[]> = {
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
  ],
  // Vamp Fatale (M9S): from cactbot's timeline and triggers (its notes on
  // punishments: Massive Impact for an unsoaked flail tower, Barbed Burst and
  // Explosion for a flail or doornail left up, Unmitigated Explosion for a
  // missed tower, Naughty Knot for leaving the Charnel Cell) and wtfdig's
  // phases; the cleaves by which set they come in. game8's names second.
  m9s: [
    { attacks: ['Vamp Stomp', 'Blast Beat'], mechanic: ['Vamp Stomp / Start', 'Vamp Stomp / Melee Pops'] },
    { attacks: ['Half Moon', 'Coffinfiller', 'Dead Wake'], mechanic: 'Sadistic Screech / First Cleave', uses: [1] },
    { attacks: ['Half Moon', 'Coffinfiller', 'Dead Wake'], mechanic: 'Sadistic Screech / Second Cleave', uses: [2] },
    {
      attacks: ['Half Moon', 'Coffinfiller', 'Dead Wake'],
      mechanic: 'Sadistic Screech / Third Cleave',
      uses: [3, 4, 5, 6],
    },
    { attacks: ['Aetherletting'], mechanic: 'Aetherletting / Start' },
    { attacks: ['Plummet', 'Massive Impact'], mechanic: 'Sadistic Screech 2 / Towers' },
    {
      attacks: ['Barbed Burst', 'Explosion'],
      mechanic: ['Sadistic Screech 2 / Flails + Nails', 'Sadistic Screech 2 / Towers'],
    },
    {
      attacks: ['Hell in a Cell', 'Bloody Bondage', 'Naughty Knot', 'Blood Lash'],
      mechanic: ['Hell in a Cell / 1st Towers', 'Hell in a Cell / Tower Priority'],
    },
    {
      attacks: ['Unmitigated Explosion'],
      mechanic: ['Hell in a Cell / 1st Towers', 'Hell in a Cell / Tower Priority'],
      uses: [1, 2],
    },
    { attacks: ['Unmitigated Explosion'], mechanic: 'Undead Deathmatch / Towers', uses: [3, 4, 5, 6] },
    {
      attacks: ['Ultrasonic Spread'],
      mechanic: ['Hell in a Cell / Ultrasonic Spread', 'Hell in a Cell / 1st Towers (Spread)'],
    },
    {
      attacks: ['Ultrasonic Amp'],
      mechanic: ['Hell in a Cell / Ultrasonic Amp', 'Hell in a Cell / 1st Towers (Stack)'],
    },
    { attacks: ['Undead Deathmatch'], mechanic: 'Undead Deathmatch / Towers' },
    { attacks: ['Sanguine Scratch'], mechanic: ['Sanguine Scratch / Cleaves', 'Sanguine Scratch / Cleaves + Tethers'] },
    { attacks: ['Breakwing Beat', 'Breakdown Drop'], mechanic: 'Sanguine Scratch / Donut + Circle' },
  ],
  // Red Hot and Deep Blue (M10S): from cactbot's timeline and triggers and
  // wtfdig's phases. Alley-oop protean sets after the first are left out:
  // their name alone can't tell the phase.
  m10s: [
    { attacks: ['Awesome Slab'], mechanic: 'Sickest Take-off / 2 Balls', uses: [1] },
    { attacks: ['Sick Swell', 'Sickest Take-off', 'Sickest Take-Off'], mechanic: 'Sickest Take-off / 2 Balls' },
    { attacks: ['Awesome Splash'], mechanic: 'Sickest Take-off / 8 Balls' },
    { attacks: ['Reverse Alley-Oop', 'Alley-Oop Double-Dip'], mechanic: 'Reverse/Double-dip / Proteans', uses: [1] },
    {
      attacks: [
        'Insane Air',
        'Blasting Snap',
        'Plunging Snap',
        'Re-Entry Blast',
        'Re-Entry Plunge',
        'Vertical Plunge',
        'Vertical Blast',
      ],
      mechanic: 'Insane Air 1 / Surfboards',
    },
    { attacks: ['Firesnaking', 'Watersnaking'], mechanic: 'Fire/Watersnaking / Debuffs' },
    { attacks: ['Deep Varial'], mechanic: 'Fire/Watersnaking / Wide Cleave' },
    { attacks: ['Hot Aerial'], mechanic: 'Fire/Watersnaking / Far Jumps' },
    { attacks: ['Cutback Blaze'], mechanic: 'Fire/Watersnaking / Cutback Blaze + TB', uses: [2, 3, 4] },
    { attacks: ['Deep Aerial', 'Xtreme Wave', 'Scathing Steam', 'Impact Zone'], mechanic: 'Deep Aerial / 1st Tether' },
    { attacks: ['Flame Floater'], mechanic: 'Arena Split / Start + Puddles', uses: [2, 3, 4, 5, 6] },
    { attacks: ['Freaky Pyrotation'], mechanic: 'Arena Split / Stacks' },
    { attacks: ['Awesome Slab'], mechanic: 'Arena Split / Stacks', uses: [2, 3] },
    { attacks: ['Xtreme Firesnaking', 'Xtreme Watersnaking'], mechanic: 'Insane Air 2 / Debuffs' },
    { attacks: ['Bailout'], mechanic: 'Insane Air 2 / Cleanses + Swaps' },
  ],
  // The Tyrant (M11S): from cactbot's timeline and triggers and wtfdig's
  // phases. Raw Steel (axe or scythe alike) and Unmitigated Explosion (three
  // mechanics' punishment) are left out: the name can't tell which.
  m11s: [
    { attacks: ['Heavy Hitter'], mechanic: 'Raw Steel Trophy / Scythe' },
    { attacks: ['Impact'], mechanic: 'Raw Steel Trophy / Axe' },
    { attacks: ['Assault Evolved', 'Heavy Weight'], mechanic: 'Assault Evolved / Axe' },
    { attacks: ['Sharp Taste'], mechanic: 'Assault Evolved / Sword' },
    { attacks: ['Sweeping Victory'], mechanic: 'Assault Evolved / Scythe' },
    { attacks: ['Dance of Domination', 'Eye of the Hurricane'], mechanic: 'Dance of Domination Trophy / Pairs' },
    {
      attacks: ['Charybdis', 'Powerful Gust', 'Assault Apex'],
      mechanic: 'Ultimate Trophy Weapons / Weapons + Tornadoes',
    },
    { attacks: ['Fearsome Fireball', 'Cosmic Kiss'], mechanic: 'Meteorain / 1st Set', uses: [1] },
    { attacks: ['Fearsome Fireball', 'Cosmic Kiss', 'Foregone Fatality'], mechanic: 'Meteorain / 2nd Set', uses: [2] },
    { attacks: ['Fearsome Fireball', 'Cosmic Kiss', 'Foregone Fatality'], mechanic: 'Meteorain / 3rd Set', uses: [3] },
    { attacks: ['Fearsome Fireball', 'Cosmic Kiss', 'Foregone Fatality'], mechanic: 'Meteorain / 4th Set', uses: [4] },
    { attacks: ['Foregone Fatality'], mechanic: 'Meteorain / 2nd Set', uses: [1] },
    { attacks: ['Triple Tyrannhilation', 'Shockwave'], mechanic: 'Meteorain / 4th Set' },
    { attacks: ['Flatliner'], mechanic: 'Arena Split / Split + Conga' },
    { attacks: ['Explosion'], mechanic: 'Arena Split / Towers' },
    {
      attacks: ['Majestic Meteor', 'Majestic Meteowrath', 'Majestic Meteorain', 'Fire Breath'],
      mechanic: 'Arena Split / Fire Breath Baits',
    },
    { attacks: ['Atomic Impact'], mechanic: 'Ecliptic Stampede / Puddles' },
    { attacks: ['Mammoth Meteor', 'Weighty Impact', 'Tough Break'], mechanic: 'Ecliptic Stampede / Towers' },
  ],
};
