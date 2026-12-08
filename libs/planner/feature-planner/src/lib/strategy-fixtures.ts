import type { WtfdigFight, WtfdigIndex } from '@everise/planner/data-access';

// A fight's strategies as wtfdig has them: Killer Voice in two strategies.
export function wtfdigFight(): WtfdigFight {
  const mechanic = (spot: string) => ({
    mechanic: 'Killer Voice',
    description: 'Raidwide',
    imageUrl: './m9s/killer-voice.webp',
    strats: [{ role: 'Healer' as const, party: 1, description: spot }],
  });
  return {
    key: 'm9s',
    patch: '74',
    title: 'AAC Heavyweight M1 (Savage)',
    strategies: [
      {
        stratName: 'hector',
        description: '',
        stratUrl: '',
        strats: [{ phaseName: 'P1', mechs: [mechanic('Shield the party')] }],
      },
      {
        stratName: 'toxic',
        description: '',
        stratUrl: '',
        strats: [{ phaseName: 'P1', mechs: [mechanic('Stand north')] }],
      },
    ],
  };
}

// wtfdig's index: the fixture's fight (Vamp Fatale, encounter 101) covered, or nothing.
export function wtfdigIndex(covered: boolean): WtfdigIndex {
  return {
    source: 'https://github.com/mczub/wtfdig',
    commit: 'aa79375',
    license: 'MIT License',
    encounters: covered ? { 101: 'm9s' } : {},
  };
}
