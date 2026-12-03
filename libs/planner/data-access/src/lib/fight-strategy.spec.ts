import type { PullTimeline } from '@everise/core/api-types';
import { castsBefore, deathGuide, maskCentre, picturePath, strategyPartners } from './fight-strategy';
import type { WtfdigFight } from './fight-strategy.model';

const fight: WtfdigFight = {
  key: 'ex8',
  patch: '75',
  title: 'The Unmaking (Extreme)',
  strategies: [
    {
      stratName: 'hector',
      description: '',
      stratUrl: '',
      strats: [
        {
          phaseName: 'Emptiness',
          mechs: [
            {
              mechanic: 'Airy/Dense Emptiness',
              description: 'Light party stacks on healers',
              imageUrl: './ex8/hector-dense.webp',
              strats: [
                { role: 'Healer', party: 2, description: 'East (B side)', imageUrl: './ex8/hector-dense-h2.webp' },
                { role: 'Melee', party: 1, description: { hector: 'West (D side)', other: 'North' } },
              ],
            },
          ],
        },
        {
          phaseName: 'Variants',
          mechs: { cw: [{ mechanic: 'Return to Nothing (Orbs)', description: 'Dodge the orbs' }] },
        },
      ],
    },
  ],
};

describe('deathGuide', () => {
  it("gives the mechanic's text, the spot's and its picture, matching every word of the attack", () => {
    expect(deathGuide(fight, 'hector', 'Dense Emptiness', 'H2')).toEqual({
      phase: 'Emptiness',
      mechanic: 'Airy/Dense Emptiness',
      about: 'Light party stacks on healers',
      spot: 'East (B side)',
      picture: 'ex8/hector-dense-h2.webp',
    });
  });

  it("takes the strategy's own text, and the mechanic's picture when the spot has none", () => {
    expect(deathGuide(fight, 'hector', 'Dense Emptiness', 'M1')).toMatchObject({
      spot: 'West (D side)',
      picture: 'ex8/hector-dense.webp',
    });
  });

  it("finds a mechanic in a phase's first set of variants", () => {
    expect(deathGuide(fight, 'hector', 'Return to Nothing', 'MT')?.about).toBe('Dodge the orbs');
  });

  it("finds a mechanic wtfdig names otherwise through the fight's aliases (Enuo's Burst: Orb Pops)", () => {
    const pops = {
      ...fight,
      strategies: [
        {
          ...fight.strategies[0],
          strats: [{ phaseName: 'Gaze of the Void', mechs: [{ mechanic: 'Orb Pops', description: 'Pop the orbs' }] }],
        },
      ],
    };
    expect(deathGuide(pops, 'hector', 'Burst', 'R1')?.mechanic).toBe('Orb Pops');
    expect(deathGuide(pops, 'hector', 'Big Burst', 'R1')?.mechanic).toBe('Orb Pops');
  });

  it("takes an alias only in its encounter, where the fight has several (M12S's halves)", () => {
    const m12s: WtfdigFight = {
      ...fight,
      key: 'm12s',
      strategies: [
        {
          ...fight.strategies[0],
          strats: [
            { phaseName: 'Grotesquerie: Act 2 (Glooper)', mechs: [{ mechanic: 'Debuffs', description: 'Towers' }] },
            {
              phaseName: 'Idyllic Dream - Platforms and Towers II',
              mechs: [{ mechanic: 'Elements', description: 'Tower elements' }],
            },
          ],
        },
      ],
    };
    const guide = (encounter?: number) => deathGuide({ ...m12s, encounter }, 'hector', 'Unmitigated Explosion', 'MT');
    expect(guide(104)?.mechanic).toBe('Debuffs');
    expect(guide(105)?.mechanic).toBe('Elements');
    expect(guide()).toBeNull();
  });

  it('takes the alias of the cast that came last before the hit, and none before any came', () => {
    const m8s: WtfdigFight = {
      ...fight,
      key: 'm8s',
      strategies: [
        {
          ...fight.strategies[0],
          strats: [
            {
              phaseName: 'Eminent + Revolutionary Reign',
              mechs: [
                { mechanic: 'Eminent', description: 'Behind the boss' },
                { mechanic: 'Revolutionary', description: 'Far away' },
              ],
            },
          ],
        },
      ],
    };
    // Eminent Reign at 40 s, Revolutionary Reign at 160 s.
    const timeline = {
      actions: [
        { id: 1, name: 'Eminent Reign' },
        { id: 2, name: 'Revolutionary Reign' },
      ],
      enemyCasts: [
        { at: 40_000, source: 9, target: -1, action: 1, castMs: 0 },
        { at: 160_000, source: 9, target: -1, action: 2, castMs: 0 },
      ],
    } as unknown as PullTimeline;
    const guide = (at: number) =>
      deathGuide(m8s, 'hector', "Wolves' Reign", 'MT', undefined, castsBefore(timeline, at))?.mechanic;
    expect(guide(45_000)).toBe('Eminent');
    expect(guide(165_000)).toBe('Revolutionary');
    expect(guide(10_000)).toBeUndefined();
    // Without the pull's casts, no guess either.
    expect(deathGuide(m8s, 'hector', "Wolves' Reign", 'MT')).toBeNull();
  });

  it("gives nothing for an attack the strategy doesn't name: no guess", () => {
    expect(deathGuide(fight, 'hector', 'Big Burst', 'MT')).toBeNull();
  });
});

describe('strategyPartners', () => {
  // Enuo's Orb Pops: each pair of spots pops the same orb.
  const pops: WtfdigFight = {
    ...fight,
    strategies: [
      {
        ...fight.strategies[0],
        strats: [
          {
            phaseName: 'Gaze of the Void',
            mechs: [
              {
                mechanic: 'Orb Pops',
                description: 'Pop the orbs',
                strats: [
                  { role: 'Ranged', party: 1, description: 'Pop 3rd CW from Tank orbs' },
                  { role: 'Ranged', party: 2, description: 'Pop 3rd CW from Tank orbs' },
                  { role: 'Melee', party: 1, description: 'Pop 2nd CW from Tank orbs' },
                ],
              },
            ],
          },
        ],
      },
    ],
  };

  it('gives the spots with the same instruction for the mechanic', () => {
    expect(strategyPartners(pops, 'hector', 'Burst', 'R1')).toEqual(['R2']);
  });

  it("gives nothing when nobody shares the spot's instruction, or the strategy has none", () => {
    expect(strategyPartners(pops, 'hector', 'Burst', 'M1')).toBeNull();
    expect(strategyPartners(pops, 'hector', 'Burst', 'MT')).toBeNull();
    expect(strategyPartners(fight, 'hector', 'Return to Nothing', 'MT')).toBeNull();
  });
});

describe('picturePath', () => {
  it("gives the path under the backend's pictures, only for wtfdig's own", () => {
    expect(picturePath('./ex8/a.webp')).toBe('ex8/a.webp');
    expect(picturePath('https://example.com/a.webp')).toBeNull();
    expect(picturePath(null)).toBeNull();
  });
});

describe('maskCentre', () => {
  it("reads a spot's mark from a circle or a gradient lit around it", () => {
    expect(maskCentre({ circles: [[50, 41, 7]] })).toEqual([50, 41]);
    expect(maskCentre('radial-gradient(circle at 24% 50%, black 9%, rgba(0, 0, 0, 0.4) 9%)')).toEqual([24, 50]);
    expect(maskCentre(undefined)).toBeNull();
    expect(maskCentre('none')).toBeNull();
  });
});
