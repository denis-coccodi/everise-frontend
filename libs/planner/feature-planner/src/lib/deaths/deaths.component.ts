import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { API_URL } from '@everise/core/http-client';
import { FieldComponent, InputComponent } from '@everise/ui/components';
import {
  DeathGuide,
  KNOCKBACKS,
  PlannerStore,
  StrategiesStore,
  deathGuide,
  strategyPartners,
  PlayedDeath,
  DeathMap,
  Spot,
  Spots,
  autoSpots,
  clockSpots,
  clockVotes,
  deadAt,
  playedDeaths,
  pullClock,
  deathMap,
  guideOf,
  placingText,
} from '@everise/planner/data-access';
import { DeathSnapshotComponent } from '../death-snapshot/death-snapshot.component';
import { readFold, saveFold } from '../fold-state';
import { SpotsComponent } from '../spots/spots.component';
import { CAUSES } from './death-causes';
import { readSpots, saveSpots } from './spots-state';

// The pull's deaths as they were played, before any replanning: when each
// player died, to what, why, and who is to blame, with what the static's
// strategy (from wtfdig) says of that mechanic for the player's spot, and its
// picture. Only for fights wtfdig covers: without a strategy, blame is
// guesswork. A section that folds away under its heading, as the timeline
// and the HP chart do.
@Component({
  selector: 'cdt-planner-deaths',
  templateUrl: './deaths.component.html',
  styleUrls: ['../fold.scss', './deaths.component.scss'],
  imports: [DeathSnapshotComponent, FieldComponent, InputComponent, SpotsComponent],
  providers: [StrategiesStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeathsComponent {
  private readonly store = inject(PlannerStore);
  protected readonly strategies = inject(StrategiesStore);
  private readonly apiUrl = inject(API_URL);
  protected readonly open = signal(readFold(FOLD_KEY));

  // Each player's spot: the log's, with the player's changes (kept by report).
  private readonly edits = signal<Spots>({});
  private readonly loaded = effect(() => this.edits.set(readSpots(this.store.code())));
  // The log's spots, by the strategy's clock spots where it has them.
  private readonly logSpots = computed<Spots>(() => {
    if (!this.store.pull.hasValue()) return {};
    const pull = this.store.pull.value();
    const fight = this.strategies.fight.hasValue() ? this.strategies.fight.value() : null;
    const strategy = this.strategies.strategy();
    const clock = fight && strategy ? clockSpots(fight, strategy) : null;
    return autoSpots(pull, clock ? clockVotes(pull, clock) : undefined);
  });
  protected readonly spots = computed<Spots>(() => ({ ...this.logSpots(), ...this.edits() }));
  protected readonly edited = computed(() => Object.keys(this.edits()).length > 0);
  protected readonly party = computed(() =>
    (this.store.pull.hasValue() ? this.store.pull.value().players : []).map((p) => ({
      id: p.id,
      // Without their spot: it's what's picked here.
      name: `${p.name}${p.job ? ` (${p.job})` : ''}`,
    })),
  );

  protected readonly deaths = computed<PlayedDeath[]>(() => {
    const { pull, catalog } = this.store;
    if (!pull.hasValue() || !catalog.hasValue()) return [];
    const fight = this.strategies.fight.hasValue() ? this.strategies.fight.value() : null;
    const strategy = this.strategies.strategy();
    const partnersOf =
      fight && strategy
        ? (attack: string, spot: Spot, use?: number) => strategyPartners(fight, strategy, attack, spot, use)
        : undefined;
    const knockbacks = (fight && KNOCKBACKS[fight.key]) || [];
    // Who was out of position at each death counts in its blame.
    const spots = this.spots();
    const timeline = pull.value();
    const guide = (d: PlayedDeath) => (fight && strategy ? guideOf(fight, strategy, d, spots, timeline) : null);
    const placingOf = (d: PlayedDeath) => deathMap(timeline, d, guide(d), fight, strategy, spots);
    return playedDeaths(pull.value(), catalog.value(), spots, partnersOf, knockbacks, placingOf);
  });
  // Each player as the section names them: "Jeros Triskel (PCT, R1)", their
  // name, job and spot.
  private readonly names = computed(() => {
    const players = this.store.pull.hasValue() ? this.store.pull.value().players : [];
    return new Map(
      players.map((p) => {
        const about = [p.job, this.spots()[p.id]].filter(Boolean).join(', ');
        return [p.id, `${p.name}${about ? ` (${about})` : ''}`];
      }),
    );
  });
  // Who was blamed how often, most first: deaths in a wipe already under way
  // only repeat the blame of the one that started it, so they don't count.
  protected readonly tally = computed(() => {
    const counts = new Map<number, number>();
    for (const d of this.deaths()) {
      if (d.cause === 'cascade') continue;
      for (const p of d.blame) counts.set(p, (counts.get(p) ?? 0) + 1);
    }
    return [...counts]
      .sort((a, b) => b[1] - a[1])
      .map(([p, n]) => `${this.name(p)} ${n}`)
      .join(', ');
  });

  protected readonly causes = CAUSES;
  protected readonly clock = pullClock;

  protected name(id: number) {
    return this.names().get(id) ?? 'someone';
  }

  protected blameOf(death: PlayedDeath) {
    if (death.blame.length) return death.blame.map((p) => this.name(p)).join(', ');
    if (death.cause === 'wipe') return 'Nobody: the boss wasn’t killed in time';
    return death.cause === 'reset' ? 'Nobody: the pull was already lost' : 'Nobody the log can name';
  }

  // What the chosen strategy says of each death's mechanic, by the death.
  protected readonly guides = computed(() => {
    const fight = this.strategies.fight.hasValue() ? this.strategies.fight.value() : null;
    const strategy = this.strategies.strategy();
    const guides = new Map<PlayedDeath, DeathGuide>();
    if (!fight || !strategy || !this.store.pull.hasValue()) return guides;
    const pull = this.store.pull.value();
    for (const d of this.deaths()) {
      const guide = guideOf(fight, strategy, d, this.spots(), pull);
      if (guide) guides.set(d, guide);
    }
    return guides;
  });

  // Each death's map, turned to its mechanic's new north, and who was out of
  // position on it (deathMap).
  protected readonly maps = computed(() => {
    const maps = new Map<PlayedDeath, DeathMap>();
    if (!this.store.pull.hasValue()) return maps;
    const fight = this.strategies.fight.hasValue() ? this.strategies.fight.value() : null;
    const strategy = this.strategies.strategy();
    for (const d of this.deaths()) {
      const map = deathMap(this.store.pull.value(), d, this.guides().get(d) ?? null, fight, strategy, this.spots());
      if (map) maps.set(d, map);
    }
    return maps;
  });

  protected offIds(map: DeathMap | undefined) {
    return (map?.orbs ?? map?.towers ?? map?.placing)?.off.map((o) => o.id) ?? [];
  }

  protected offText(map: DeathMap) {
    return placingText(map, (id) => this.name(id), this.spots());
  }

  // Who was already dead when each player died: their name, job and spot.
  protected readonly alreadyDead = computed(() => {
    const dead = new Map<PlayedDeath, string>();
    if (!this.store.pull.hasValue()) return dead;
    const pull = this.store.pull.value();
    for (const d of this.deaths()) {
      const before = deadAt(pull, d.at).filter((id) => id !== d.player);
      const named = before.map((id) => this.name(id));
      if (named.length) dead.set(d, named.join(', '));
    }
    return dead;
  });

  protected pictureUrl(path: string) {
    return `${this.apiUrl}/planner/pictures/${path}`;
  }

  protected setSpot({ player, spot }: { player: number; spot: Spot }) {
    this.edits.update((e) => ({ ...e, [player]: spot }));
    saveSpots(this.store.code(), this.edits());
  }

  protected resetSpots() {
    this.edits.set({});
    saveSpots(this.store.code(), {});
  }

  protected toggle() {
    this.open.update((o) => !o);
    saveFold(FOLD_KEY, this.open());
  }
}

// Where the browser keeps whether the section was left open.
const FOLD_KEY = 'planner.deaths';
