import type { StrategyAlias } from './fight-strategy.model';

// The Savage fights' aliases (strategy-aliases.ts).
export const SAVAGE_ALIASES: Record<string, StrategyAlias[]> = {
  // Black Cat (M1S): the Mouser tiles, wtfdig's one mechanic.
  m1s: [
    { attacks: ['Mouser', 'Copycat', 'Elevate and Eviscerate', 'Shockwave', 'Impact'], mechanic: 'Mouser / Setup' },
  ],
  // Wicked Thunder (M4S): from cactbot's timeline and triggers (its notes name
  // the punishments) and wtfdig's phases; Electrope Edge and the cannons by
  // which time they came.
  m4s: [
    { attacks: ['Bewitching Flight'], mechanic: 'Bewitching Flight / Line AoEs' },
    { attacks: ['Electrifying Witch Hunt', 'Forked Lightning'], mechanic: 'Electrifying Witch Hunt / First spreads' },
    { attacks: ['Witch Hunt'], mechanic: 'Electrifying Witch Hunt / First spreads', uses: [1] },
    {
      attacks: ['Narrowing Witch Hunt', 'Widening Witch Hunt', 'Thundering', 'Lightning Vortex'],
      mechanic: 'Narrowing/Widening Witch Hunt / In/Out + Baits',
    },
    { attacks: ['Witch Hunt'], mechanic: 'Narrowing/Widening Witch Hunt / In/Out + Baits', uses: [2, 3, 4, 5, 6] },
    {
      attacks: ['Electrope Edge', 'Witchgleam', 'Spark II', 'Spark III', 'Sidewise Spark', 'Lightning Cage'],
      mechanic: 'Electrope Edge 1 / Cubes',
      uses: [1],
    },
    { attacks: ['Electrope Edge'], mechanic: 'Electrope Edge 2 / Debuffs', uses: [2] },
    { attacks: ['Four Star'], mechanic: 'Electrope Edge 1 / Partners (4 orbs)', uses: [1] },
    { attacks: ['Four Star'], mechanic: 'Electrope Edge 2 / Partners', uses: [2, 3] },
    { attacks: ['Eight Star'], mechanic: 'Electrope Edge 1 / Spread (8 orbs)', uses: [1] },
    { attacks: ['Eight Star'], mechanic: 'Electrope Edge 2 / Spread', uses: [2, 3] },
    { attacks: ['Electron Stream', 'Axe Current', 'Spinning Current'], mechanic: 'Ion Cannons / Electron Stream' },
    { attacks: ['Positron Stream', 'Negatron Stream'], mechanic: 'Ion Cannons / Electron Stream', uses: [1, 2, 3] },
    {
      attacks: ['Positron Stream', 'Negatron Stream'],
      mechanic: 'Sunrise Sabbath / Cannon Baits',
      uses: [4, 5, 6, 7, 8],
    },
    {
      attacks: [
        'Electrope Transplant',
        'Fulminous Field',
        'Conduction Point',
        'Forked Fissures',
        'Soulshock',
        'Impact',
        'Cannonbolt',
      ],
      mechanic: 'Transition / Cones + Wild Charge',
    },
    { attacks: ['Wicked Blaze', 'Sabertail'], mechanic: 'Exaflares / LP Stacks' },
    { attacks: ['Mustard Bomb', 'Kindling Cauldron'], mechanic: 'Mustard Bomb / Spread + Rot' },
    { attacks: ['Midnight Sabbath', 'Wicked Fire'], mechanic: 'Midnight Sabbath / Clone Cannon/Wings' },
    // Raining Swords: the column towers (a missed one hits everyone).
    { attacks: ['Chain Lightning', 'Raining Swords', 'Flame Slash'], mechanic: 'Chain Lightning / Towers + Swords' },
    // Soaring Soulpress: Sunrise Sabbath's towers (a missed one hits everyone).
    { attacks: ['Soaring Soulpress'], mechanic: 'Sunrise Sabbath / Towers' },
    // An Electrical Condenser hit four times or more.
    { attacks: ['Unmitigated Explosion'], mechanic: 'Electrope Edge 2 / Debuffs' },
    // A Collider Conductor not cleansed by Axe Current.
    { attacks: ['Collider Current', 'Collider Conductor'], mechanic: 'Ion Cannons / Cannon Debuffs' },
    { attacks: ['Scattered Burst', 'Concentrated Burst'], mechanic: 'Midnight Sabbath / Clone Cannon/Wings' },
    { attacks: ['Sunrise Sabbath', 'Ion Cluster'], mechanic: 'Sunrise Sabbath / Cannon Baits' },
    { attacks: ['Sword Quiver', 'Laceration'], mechanic: 'Sword Quiver (Enrage) / Partner Stacks' },
  ],
  // Dancing Green (M5S): from cactbot's timeline and triggers (its notes name
  // the punishments) and wtfdig's phases.
  m5s: [
    { attacks: ['Play A-Side', 'Play A-side'], mechanic: '#-snap Twist / A-Side' },
    { attacks: ['Play B-Side', 'Play B-side'], mechanic: '#-snap Twist / B-Side' },
    // The twist's cleaves before the stacks: the side the record was last
    // flipped to (Flip to A-Side, then Play A-Side's role stacks).
    {
      attacks: [
        '2-Snap Twist & Drop the Needle',
        '2-snap Twist & Drop the Needle',
        '3-Snap Twist & Drop the Needle',
        '3-snap Twist & Drop the Needle',
        '4-Snap Twist & Drop the Needle',
        '4-snap Twist & Drop the Needle',
        'Drop the Needle',
      ],
      mechanic: '#-snap Twist / A-Side',
      after: ['Flip to A-Side', 'Flip to A-side'],
    },
    {
      attacks: [
        '2-Snap Twist & Drop the Needle',
        '2-snap Twist & Drop the Needle',
        '3-Snap Twist & Drop the Needle',
        '3-snap Twist & Drop the Needle',
        '4-Snap Twist & Drop the Needle',
        '4-snap Twist & Drop the Needle',
        'Drop the Needle',
      ],
      mechanic: '#-snap Twist / B-Side',
      after: ['Flip to B-Side', 'Flip to B-side'],
    },
    { attacks: ['Disco Infernal'], mechanic: 'Disco Infernal 1 / Spotlights', uses: [1] },
    { attacks: ['Disco Infernal'], mechanic: 'Disco Infernal 2 / Spotlights', uses: [2, 3] },
    { attacks: ['Inside Out', 'Outside In'], mechanic: 'Disco Infernal 1 / Spotlights' },
    {
      attacks: [
        'Arcady Night Fever',
        'Arcady Night Encore',
        'Get Down!',
        "Let's Dance!",
        "Let's Dance! Remix",
        "Let's Pose!",
      ],
      mechanic: 'Arcady Night Fever 1/2 / Proteans',
    },
    { attacks: ['Minor Freak Out'], mechanic: 'Arcady Night Fever 1/2 / Debuffs' },
    { attacks: ['Ride the Waves', 'Quarter Beats', 'Eighth Beats'], mechanic: 'Ride the Waves / Stacks/Spreads' },
    {
      attacks: ['Frogtourage', 'Moonburn', 'Back-Up Dance', 'Back-up Dance'],
      mechanic: 'Frogtourage 1 / Stacks/Spreads',
    },
    { attacks: ['Do the Hustle'], mechanic: 'More Amphibians / Baits' },
  ],
  // Sugar Riot (M6S): from cactbot's timeline and triggers (its notes name the
  // punishments) and wtfdig's phases. The adds waves are left out: the log
  // can't tell the wave.
  m6s: [
    {
      attacks: ['Wingmark', 'Double Style', 'Color Clash', 'Bad Breath', 'Dark Mist'],
      mechanic: 'Wingmark/Double Style / Light Parties',
    },
    { attacks: ['Sticky Mousse'], mechanic: 'Sticky Mousse / Stacks' },
    { attacks: ['Burst'], mechanic: 'Sticky Mousse / Stacks', uses: [1, 2] },
    { attacks: ['Spray Pain'], mechanic: 'Cactus Dodges / Stack + Short Defamations' },
    { attacks: ['Brûlée', 'Crowd Brûlée'], mechanic: 'Quicksand + Healer Defamations / Party + Healer Defamations' },
    { attacks: ['Pudding Graf'], mechanic: 'Quicksand + Bombs / Bombs' },
    {
      attacks: ['Taste of Thunder', 'Lightning Bolt', 'Levin Drop'],
      mechanic: 'Sugarscape (River) / Lightning (Spreads)',
    },
    { attacks: ['Taste of Fire'], mechanic: 'Sugarscape (River) / Fire (Stacks)' },
    { attacks: ['Pudding Party', 'Mousse Drip', 'Moussacre'], mechanic: 'Pudding Party / Towers' },
    // The adds: the Gimme Cat's enrage (Hangry Hiss), the Mu's (Ore-Rigato), wave 3's raidwide, and the
    // Jabberwock that kills the healer it binds; the squirrels must die before their enrage in wave 3.
    { attacks: ['Hangry Hiss', 'Ore-Rigato', 'Ready Ore Not', 'Manxome Windersnatch'], mechanic: 'Adds / Wave 3' },
    // The thundercloud kills whoever it touches.
    { attacks: ['Highlightning', 'Lightning Storm'], mechanic: 'Sugarscape (River) / Lightning (Spreads)' },
  ],
  // Brute Abombinator (M7S): from cactbot's timeline and triggers (its notes
  // name the punishments) and wtfdig's phases; Strange Seeds by the boss's
  // side, south first.
  m7s: [
    { attacks: ['Sinister Seeds', 'Spore Sac'], mechanic: 'Sinister Seeds / Puddles' },
    { attacks: ['Pollen', 'Roots of Evil'], mechanic: 'Sinister Seeds / Seeds' },
    { attacks: ['Tendrils of Terror'], mechanic: 'Sinister Seeds / Seeds', uses: [1] },
    { attacks: ['Electrogenetic Force'], mechanic: 'Brutish Swing 1 / Spreads' },
    { attacks: ['Abominable Blink'], mechanic: 'Abominable Blink / Flare' },
    {
      attacks: ['Strange Seeds', 'Sporesplosion'],
      mechanic: ['Strange Seeds (Boss South) / Seeds + Tethers', 'Strange Seeds (Boss North) / Seeds + Tethers'],
    },
    {
      attacks: ['Tendrils of Terror'],
      mechanic: ['Strange Seeds (Boss South) / Seeds + Tethers', 'Strange Seeds (Boss North) / Seeds + Tethers'],
      uses: [2, 3, 4, 5, 6],
    },
    {
      attacks: ['Killer Seeds'],
      mechanic: ['Strange Seeds (Boss South) / Stacks', 'Strange Seeds (Boss North) / Stacks'],
    },
    { attacks: ['Glower Power'], mechanic: 'Stoneringers 1 / Glower Spreads' },
    // Not phase 2's Thorny Deathmatch (the tank's tether): wtfdig has no
    // mechanic for it.
    { attacks: ['Debris Deathmatch'], mechanic: 'Debris Deathmatch / Tethers' },
    // The tethers' damage, its level by how far they're stretched: phase 2's
    // tethers deal it too, so only once Debris Deathmatch is cast (the last
    // Deathmatch; the wipes' deaths come then).
    {
      attacks: ['Thorns of Death I', 'Thorns of Death II', 'Thorns of Death III', 'Thorns of Death IV'],
      mechanic: 'Debris Deathmatch / Tethers',
      after: ['Debris Deathmatch'],
    },
    { attacks: ['Stoneringer 2: Stoneringers'], mechanic: 'Stoneringers 2 / Seeds' },
  ],
  // Howling Blade (M8S): from cactbot's timeline and triggers (its notes name
  // the punishments) and wtfdig's phases. Wolves' Reign, Sovereign Scar and
  // Reign's End are left out: they come with both Eminent and Revolutionary
  // Reign.
  m8s: [
    { attacks: ['Eminent Reign'], mechanic: 'Eminent + Revolutionary Reign / Eminent' },
    { attacks: ['Revolutionary Reign'], mechanic: 'Eminent + Revolutionary Reign / Revolutionary' },
    // The jump and its follow-ups (first hit 3 to 10 s after): whichever Reign
    // was cast last.
    {
      attacks: ["Wolves' Reign", "Reign's End", 'Sovereign Scar'],
      mechanic: 'Eminent + Revolutionary Reign / Eminent',
      after: ['Eminent Reign'],
    },
    {
      attacks: ["Wolves' Reign", "Reign's End", 'Sovereign Scar'],
      mechanic: 'Eminent + Revolutionary Reign / Revolutionary',
      after: ['Revolutionary Reign'],
    },
    { attacks: ['Millennial Decay', 'Breath of Decay'], mechanic: 'Millennial Decay / Start' },
    { attacks: ['Aero III', 'Gust'], mechanic: 'Millennial Decay / Spreads' },
    { attacks: ['Winds of Decay'], mechanic: 'Millennial Decay / Towers' },
    { attacks: ['Prowling Gale'], mechanic: 'Millennial Decay / Towers', uses: [1] },
    { attacks: ['Prowling Gale'], mechanic: 'Prowling Gale / Towers', uses: [2, 3, 4] },
    {
      attacks: [
        'Terrestrial Rage',
        'Fanged Charge',
        'Heavensearth',
        'Suspended Stone',
        'Shadowchase',
        'Roaring Wind',
        'Weal of Stone',
      ],
      mechanic: 'Terrestrial Rage 1 / Spreads',
      uses: [1],
    },
    {
      attacks: [
        'Terrestrial Rage',
        'Fanged Charge',
        'Heavensearth',
        'Suspended Stone',
        'Shadowchase',
        'Roaring Wind',
        'Weal of Stone',
      ],
      mechanic: 'Terrestrial Rage 2 / Spreads',
      uses: [2, 3],
    },
    {
      attacks: ["Moonbeam's Bite"],
      mechanic: 'Beckon Moonlight / First Set (Stack/Spread 1 + Cleaves 1/2)',
      uses: [1, 2],
    },
    {
      attacks: ["Moonbeam's Bite"],
      mechanic: 'Beckon Moonlight / Second Set (Cleaves 3/4 + Stack/Spread 2)',
      uses: [3, 4],
    },
    { attacks: ['Quake III'], mechanic: 'Quake III / Stacks' },
    { attacks: ['Twofold Tempest'], mechanic: 'Twofold Tempest / Tethers' },
    { attacks: ["Lone Wolf's Lament"], mechanic: "Lone Wolf's Lament / Start" },
  ],
  // Vamp Fatale (M9S): from cactbot's timeline and triggers (its notes name
  // the punishments) and wtfdig's phases: Massive Impact for an unsoaked flail
  // tower, Barbed Burst and Explosion for a flail or doornail left up, Naughty
  // Knot for leaving the Charnel Cell; the cleaves by which set they come in.
  // game8's names second.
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
  // Red Hot and Deep Blue (M10S): from cactbot's timeline and triggers (its
  // notes name the punishments) and wtfdig's phases. Alley-oop protean sets
  // after the first are left out: their name alone can't tell the phase.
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
  // The Tyrant (M11S): from cactbot's timeline and triggers (its notes name
  // the punishments) and wtfdig's phases. Raw Steel (axe or scythe alike) and
  // Unmitigated Explosion (three mechanics' punishment) are left out: the name
  // can't tell which.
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
