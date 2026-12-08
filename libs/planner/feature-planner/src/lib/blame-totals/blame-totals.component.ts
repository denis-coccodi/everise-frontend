import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { PullTimeline } from '@everise/core/api-types';
import { AuthStore } from '@everise/auth/data-access';
import {
  BlameRow,
  PlannerService,
  PlannerStore,
  Spots,
  StrategiesStore,
  blameTotals,
  pullDeaths,
  pullSpots,
} from '@everise/planner/data-access';
import { ButtonComponent } from '@everise/ui/components';
import { catchError, concatMap, from, of, type Subscription } from 'rxjs';

// How often each player was blamed over all of the fight's pulls in the log, and per pull they were in: someone in ten
// pulls gathers more than someone in one. Each pull is judged as the deaths section judges the one open (the strategy
// chosen, the spots with the user's changes, the other groups' kills read for it). Reading every pull costs FFLogs
// lookups, so it's on a button, for members: a guest may read only 10 new pulls an hour.
@Component({
  selector: 'cdt-planner-blame-totals',
  templateUrl: './blame-totals.component.html',
  styleUrl: './blame-totals.component.scss',
  imports: [ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BlameTotalsComponent {
  // The user's spot changes, kept by report.
  readonly edits = input<Spots>({});

  private readonly store = inject(PlannerStore);
  private readonly strategies = inject(StrategiesStore);
  private readonly service = inject(PlannerService);
  private readonly auth = inject(AuthStore);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly member = computed(() => this.auth.loggedIn());
  // Known to be a guest only once the sign-in check is done, as the page's own guest note.
  protected readonly guest = computed(() => this.auth.getUserLoaded() && !this.auth.loggedIn());
  // The open pull's fight, with all its pulls in the log.
  protected readonly encounter = computed(
    () => this.store.encounters().find((e) => e.pulls.some((p) => p.id === this.store.pullId())) ?? null,
  );
  private readonly key = computed(() => `${this.store.code()}:${this.encounter()?.encounterId}`);

  // The pulls read so far, for the report and fight they were read for.
  private readonly read = signal<{ key: string; total: number; done: number; timelines: PullTimeline[] } | null>(null);
  private reading?: Subscription;
  protected readonly progress = computed(() => {
    const r = this.read();
    return r && r.key === this.key() && r.done < r.total ? r : null;
  });

  protected readonly rows = computed<BlameRow[] | null>(() => {
    const r = this.read();
    const { pull, catalog } = this.store;
    if (!r || r.key !== this.key() || r.done < r.total || !catalog.hasValue()) return null;
    const fight = this.strategies.fight.hasValue() ? this.strategies.fight.value() : null;
    const strategy = this.strategies.strategy();
    // The other groups' kills read for the open pull are of the same fight: each pull's evidence, as it would be open.
    const open = pull.hasValue() ? pull.value() : null;
    const clears = open?.clears ? { clears: open.clears, clearsFrom: open.clearsFrom } : {};
    return blameTotals(
      r.timelines.map((t) => {
        const timeline = open && t.pullId === open.pullId ? open : { ...t, ...clears };
        const spots = pullSpots(t, fight, strategy, this.edits());
        return { timeline: t, deaths: pullDeaths(timeline, catalog.value(), fight, strategy, spots) };
      }),
    );
  });
  // Pulls that couldn't be read (archived, gone private, over the hour's lookups).
  protected readonly skipped = computed(() => {
    const r = this.read();
    return r && r.key === this.key() ? r.total - r.timelines.length : 0;
  });

  protected readonly caption = computed(() => {
    const e = this.encounter();
    return e ? `Blamed over all ${e.pulls.length} pulls of ${e.name}` : '';
  });
  protected readonly skippedText = computed(() => {
    const n = this.skipped();
    if (!n) return '';
    return n === 1 ? "1 pull couldn't be read and is left out." : `${n} pulls couldn't be read and are left out.`;
  });

  // Reads the fight's pulls in turn (the open one as it's loaded), then counts.
  protected count() {
    const encounter = this.encounter();
    const code = this.store.code();
    if (!encounter || !code || !this.member()) return;
    const key = this.key();
    const open = this.store.pull.hasValue() ? this.store.pull.value() : null;
    const ids = encounter.pulls.map((p) => p.id);
    this.read.set({ key, total: ids.length, done: 0, timelines: [] });
    this.reading?.unsubscribe();
    this.reading = from(ids)
      .pipe(
        concatMap((id) =>
          open?.pullId === id ? of(open) : this.service.pull(code, id).pipe(catchError(() => of(null))),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((t) =>
        this.read.update((r) =>
          r && r.key === key ? { ...r, done: r.done + 1, timelines: t ? [...r.timelines, t] : r.timelines } : r,
        ),
      );
  }

  protected name(row: BlameRow) {
    return row.jobs.length ? `${row.name} (${row.jobs.join('/')})` : row.name;
  }

  protected perPull(row: BlameRow) {
    return row.perPull.toFixed(2);
  }
}
