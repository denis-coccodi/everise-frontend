import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { WtfdigFight } from './fight-strategy.model';
import { STRATEGY_ALIASES } from './strategy-aliases';

// The wtfdig data the app ships (apps/everise/src/assets/wtfdig).
const fightOf = (key: string) =>
  JSON.parse(
    readFileSync(resolve(__dirname, '../../../../../apps/everise/src/assets/wtfdig', `${key}.json`), 'utf8'),
  ) as WtfdigFight;

// Every mechanic of every strategy, as "Phase / Mechanic" and by name.
function namesOf(fight: WtfdigFight): Set<string> {
  const names = new Set<string>();
  for (const strategy of fight.strategies) {
    for (const phase of strategy.strats) {
      const sets = Array.isArray(phase.mechs) ? [phase.mechs] : Object.values(phase.mechs ?? {});
      for (const mechs of sets) {
        for (const m of mechs) {
          names.add(m.mechanic);
          names.add(`${phase.phaseName} / ${m.mechanic}`);
        }
      }
    }
  }
  return names;
}

describe('STRATEGY_ALIASES', () => {
  it("names only mechanics its fight's wtfdig strategies have", () => {
    const missing: string[] = [];
    for (const [key, aliases] of Object.entries(STRATEGY_ALIASES)) {
      const names = namesOf(fightOf(key));
      for (const alias of aliases) {
        const targets = [alias.mechanic].flat();
        if (!targets.some((t) => names.has(t))) missing.push(`${key}: ${targets.join(' | ')}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
