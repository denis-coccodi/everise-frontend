import { computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { patchState, signalStore, withComputed, withMethods, withProps, withState } from '@ngrx/signals';
import { map, of } from 'rxjs';
import { PlannerService } from './planner.service';
import { PlannerStore } from './planner.store';

// The fight strategies of wtfdig (https://wtfdig.info) for the pull open,
// provided by the deaths section: which fights it covers (read once), the
// open pull's fight when it's one of them, and the strategy chosen for that
// fight (kept by the browser, by fight).
export const StrategiesStore = signalStore(
  withState({ chosen: {} as Record<string, string> }),
  withProps((_, service = inject(PlannerService), planner = inject(PlannerStore)) => {
    const index = rxResource({ stream: () => service.strategyIndex() });
    const fightKey = computed(() => {
      const encounter = planner.picked()?.encounterId;
      return index.hasValue() && encounter !== undefined ? (index.value()?.encounters[encounter] ?? null) : null;
    });
    // The fight, with the pull's encounter on it (an alias may hold for one
    // encounter only, where a fight has several: M12S's two halves).
    const fight = rxResource({
      params: computed(() => {
        const key = fightKey();
        return key ? { key, encounter: planner.picked()?.encounterId } : undefined;
      }),
      stream: ({ params }) =>
        params
          ? service.strategyFight(params.key).pipe(map((f) => f && { ...f, encounter: params.encounter }))
          : of(null),
    });
    return { fightKey, fight: fight.asReadonly() };
  }),
  withComputed((store) => ({
    // Whether wtfdig covers the pull's fight: the deaths section shows only then.
    covered: computed(() => store.fightKey() !== null && store.fight.hasValue() && !!store.fight.value()),
    // The strategy chosen for the fight: the browser's, else wtfdig's first.
    strategy: computed(() => {
      const fight = store.fight.hasValue() ? store.fight.value() : null;
      if (!fight) return null;
      const kept = store.chosen()[fight.key] ?? readStrategy(fight.key);
      return fight.strategies.find((s) => s.stratName === kept)?.stratName ?? fight.strategies[0]?.stratName ?? null;
    }),
  })),
  withMethods((store) => ({
    choose(name: string) {
      const key = store.fightKey();
      if (!key) return;
      patchState(store, { chosen: { ...store.chosen(), [key]: name } });
      saveStrategy(key, name);
    },
  })),
);

const strategyKey = (fight: string) => `planner.strategy.${fight}`;

function readStrategy(fight: string): string | null {
  try {
    return localStorage.getItem(strategyKey(fight));
  } catch {
    return null;
  }
}

function saveStrategy(fight: string, name: string) {
  try {
    localStorage.setItem(strategyKey(fight), name);
  } catch {
    // Not kept (a private window): wtfdig's first strategy next time.
  }
}
