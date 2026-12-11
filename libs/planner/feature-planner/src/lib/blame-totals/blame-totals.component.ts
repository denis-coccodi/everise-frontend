import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { ActionCatalog, PullTimeline } from '@everise/core/api-types';
import type { ReferencedTimeline } from '@everise/planner/scheduler';
import { AuthStore } from '@everise/auth/data-access';
import {
  BlameRow,
  PlannerService,
  PullBlame,
  PlannerStore,
  Spots,
  StrategiesStore,
  blameTotals,
  pullBlame,
  pullDeaths,
  pullSpots,
} from '@everise/planner/data-access';
import { ButtonComponent } from '@everise/ui/components';
import { catchError, concatMap, from, of, type Subscription } from 'rxjs';

// How often each player was blamed over all of the fight's pulls in the log, and per pull they were in: someone in ten
// pulls gathers more than someone in one. Each pull is judged as the deaths section judges the one open (the strategy
// chosen, the spots with the user's changes, the other groups' kills read for it). Reading every pull costs FFLogs
// lookups, so it's on a button, for members: a guest may read only 10 new pulls an hour. Each pull is judged as soon as
// it's read and only its blames are kept (`pullBlame`), so a long progression's timelines aren't all held at once; a
// change of strategy or spots afterwards asks for a new count.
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

  // What the pulls are judged by: the strategy chosen and the user's spot changes.
  private readonly basis = computed(() => JSON.stringify([this.strategies.strategy(), this.edits()]));

  // The pulls' blames so far, for the report and fight they were read for, and what they were judged by.
  private readonly read = signal<{
    key: string;
    basis: string;
    total: number;
    done: number;
    blames: PullBlame[];
  } | null>(null);
  private reading?: Subscription;
  protected readonly progress = computed(() => {
    const r = this.read();
    return r && r.key === this.key() && r.done < r.total ? r : null;
  });

  protected readonly rows = computed<BlameRow[] | null>(() => {
    const r = this.read();
    return r && r.key === this.key() && r.done === r.total ? blameTotals(r.blames) : null;
  });
  // Counted with another strategy or other spots than the page has now.
  protected readonly stale = computed(() => {
    const r = this.read();
    return !!r && r.key === this.key() && r.basis !== this.basis();
  });
  // Pulls can be judged once the open pull, the catalog and the fight's strategies (if any) are loaded.
  protected readonly ready = computed(
    () => this.store.pull.hasValue() && this.store.catalog.hasValue() && !this.strategies.fight.isLoading(),
  );

  // Pulls that couldn't be read (archived, gone private, over the hour's lookups).
  protected readonly skipped = computed(() => {
    const r = this.read();
    return r && r.key === this.key() ? r.total - r.blames.length : 0;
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

  // Reads the fight's pulls in turn (the open one as it's loaded), judging each as it comes.
  protected count() {
    const encounter = this.encounter();
    const code = this.store.code();
    const { pull, catalog } = this.store;
    if (!encounter || !code || !this.member() || !this.ready() || !pull.hasValue() || !catalog.hasValue()) return;
    const key = this.key();
    const open = pull.value();
    const actions = catalog.value();
    const ids = encounter.pulls.map((p) => p.id);
    this.read.set({ key, basis: this.basis(), total: ids.length, done: 0, blames: [] });
    this.reading?.unsubscribe();
    this.reading = from(ids)
      .pipe(
        concatMap((id) =>
          open.pullId === id ? of(open) : this.service.pull(code, id).pipe(catchError(() => of(null))),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((t) => {
        const blame = t && this.judge(t, open, actions);
        this.read.update((r) =>
          r && r.key === key ? { ...r, done: r.done + 1, blames: blame ? [...r.blames, blame] : r.blames } : r,
        );
      });
  }

  // One pull judged as the deaths section judges the open one: by the strategy chosen, the spots with the user's
  // changes, and the other groups' kills read for the open pull (the same fight's). Only its blames are kept.
  private judge(t: PullTimeline, open: ReferencedTimeline, catalog: ActionCatalog): PullBlame {
    return untracked(() => {
      const fight = this.strategies.fight.hasValue() ? this.strategies.fight.value() : null;
      const strategy = this.strategies.strategy();
      const clears = open.clears ? { clears: open.clears, clearsFrom: open.clearsFrom } : {};
      const timeline = t.pullId === open.pullId ? open : { ...t, ...clears };
      const spots = pullSpots(t, fight, strategy, this.edits());
      return pullBlame(t, pullDeaths(timeline, catalog, fight, strategy, spots));
    });
  }

  protected name(row: BlameRow) {
    return row.jobs.length ? `${row.name} (${row.jobs.join('/')})` : row.name;
  }

  protected perPull(row: BlameRow) {
    return row.perPull.toFixed(2);
  }
}
