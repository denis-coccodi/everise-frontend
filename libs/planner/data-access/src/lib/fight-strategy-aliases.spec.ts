import { vi } from 'vitest';
import { deathGuide } from './fight-strategy';
import type { WtfdigFight } from './fight-strategy.model';

// A fight whose strategies name mechanics alike across phases ("Start"),
// with aliases by phase, by which time the attack came, and with a second
// name for a strategy that names it otherwise.
vi.mock('./strategy-aliases', () => ({
  STRATEGY_ALIASES: {
    m9s: [
      { attacks: ['Vamp Stomp', 'Blast Beat'], mechanic: 'Vamp Stomp / Start' },
      { attacks: ['Aetherletting'], mechanic: ['Aetherletting / Start', 'Aetherletting Spread'] },
      { attacks: ['Sadistic Screech'], mechanic: 'Sadistic Screech / First Cleave', uses: [1] },
      { attacks: ['Sadistic Screech'], mechanic: 'Sadistic Screech 2 / Towers', uses: [2, 3] },
    ],
  },
}));

const mech = (mechanic: string, description: string) => ({ mechanic, description });
const fight = (stratName: string, aetherletting: string): WtfdigFight => ({
  key: 'm9s',
  patch: '74',
  title: 'AAC Heavyweight M1 (Savage)',
  strategies: [
    {
      stratName,
      description: '',
      stratUrl: '',
      strats: [
        { phaseName: 'Vamp Stomp', mechs: [mech('Start', 'Dodge near your marker')] },
        { phaseName: 'Sadistic Screech', mechs: [mech('First Cleave', 'Dodge the cleave')] },
        { phaseName: 'Aetherletting', mechs: [mech(aetherletting, 'Drop the AoE at the edge')] },
        { phaseName: 'Sadistic Screech 2', mechs: [mech('Towers', 'MT north, OT south')] },
      ],
    },
  ],
});

describe('deathGuide with aliases', () => {
  it('finds a mechanic by its phase, where its name repeats across phases', () => {
    expect(deathGuide(fight('toxic', 'Start'), 'toxic', 'Blast Beat', 'MT')).toMatchObject({
      phase: 'Vamp Stomp',
      mechanic: 'Start',
    });
    expect(deathGuide(fight('toxic', 'Start'), 'toxic', 'Aetherletting', 'MT')).toMatchObject({
      phase: 'Aetherletting',
      mechanic: 'Start',
    });
  });

  it('tries the next name for a strategy that names the mechanic otherwise', () => {
    expect(deathGuide(fight('game8', 'Aetherletting Spread'), 'game8', 'Aetherletting', 'MT')).toMatchObject({
      phase: 'Aetherletting',
      mechanic: 'Aetherletting Spread',
    });
  });

  it('picks the mechanic by which time the attack came in the pull', () => {
    const f = fight('toxic', 'Start');
    expect(deathGuide(f, 'toxic', 'Sadistic Screech', 'MT', 1)?.phase).toBe('Sadistic Screech');
    expect(deathGuide(f, 'toxic', 'Sadistic Screech', 'MT', 2)?.phase).toBe('Sadistic Screech 2');
  });
});
