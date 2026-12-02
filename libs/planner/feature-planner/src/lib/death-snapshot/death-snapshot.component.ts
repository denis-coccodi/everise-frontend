import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PullSnapshot, Spots, pullClock } from '@everise/planner/data-access';

// Where everyone stood when the hit that killed a player landed, drawn from
// the log's positions (top-down, around the arena's centre): a dot a player,
// the one who died marked; players standing together share one label
// ("M1 H1"); the enemies that cast then as rings named by what they cast
// (Enuo's orbs where they popped), the boss filled. Turned to the mechanic's
// new north where it has one (the tanks' orbs at the top), as the strategy's
// picture is drawn. The caption names the spots the log has no position for
// then. Next to the strategy's picture, to compare.
@Component({
  selector: 'cdt-planner-death-snapshot',
  templateUrl: './death-snapshot.component.html',
  styleUrl: './death-snapshot.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeathSnapshotComponent {
  readonly snapshot = input.required<PullSnapshot>();
  readonly spots = input.required<Spots>();
  readonly died = input.required<number>();
  // The players not where the strategy puts their spot: ringed.
  readonly off = input<number[]>([]);

  // The square drawn, around the arena's centre.
  protected readonly area = computed(() => {
    const { centre, half } = this.snapshot();
    return { x: centre.x - half, y: centre.y - half, side: half * 2 };
  });
  protected readonly viewBox = computed(() => {
    const { x, y, side } = this.area();
    return `${x} ${y} ${side} ${side}`;
  });
  // Dots and labels in proportion to the area drawn.
  protected readonly radius = computed(() => this.area().side / 32);
  // Players standing together, one label each group, above its middle.
  protected readonly labels = computed(() => {
    const r = this.radius();
    const groups: { x: number; y: number; spots: string[] }[] = [];
    for (const p of this.snapshot().players) {
      const near = groups.find((g) => Math.hypot(g.x - p.x, g.y - p.y) <= r * 2.5);
      if (near) near.spots.push(this.spotOf(p.id));
      else groups.push({ x: p.x, y: p.y, spots: [this.spotOf(p.id)] });
    }
    return groups.map((g) => ({ x: g.x, y: g.y - r * 1.5, text: g.spots.join(' ') }));
  });
  protected readonly time = computed(() => pullClock(this.snapshot().at));
  // The spots the log places nobody at then.
  protected readonly unplaced = computed(() => {
    const placed = new Set(this.snapshot().players.map((p) => p.id));
    return Object.entries(this.spots())
      .filter(([id]) => !placed.has(Number(id)))
      .map(([, spot]) => spot)
      .join(', ');
  });
  // What is at the top: the mechanic's new north, or the arena's.
  protected readonly top = computed(() => {
    const north = this.snapshot().north;
    return north ? `turned so ${north} is at the top (the mechanic's new north)` : 'north up';
  });
  protected readonly label = computed(() => {
    const { players, enemies } = this.snapshot();
    const n = players.length;
    const orbs = enemies.filter((e) => !e.boss).length;
    const missing = this.unplaced() ? ` No position then for ${this.unplaced()}.` : '';
    const drawn = orbs ? `, ${orbs} ${orbs === 1 ? 'enemy' : 'enemies'} as they cast` : '';
    return `Where everyone stood at ${this.time()}, from the log, ${this.top()}: ${n} ${n === 1 ? 'player' : 'players'} placed${drawn}.${missing}`;
  });

  // Where an enemy's name goes: beyond its ring, away from the arena's centre,
  // clear of the players standing on it (their labels are above them).
  protected nameAt(e: { x: number; y: number }) {
    const { centre } = this.snapshot();
    const r = this.radius();
    const dx = e.x - centre.x;
    const dy = e.y - centre.y;
    const far = Math.hypot(dx, dy);
    const [ux, uy] = far < 1 ? [0, 1] : [dx / far, dy / far];
    // The text's baseline sits a little below its middle.
    return { x: e.x + ux * r * 3, y: e.y + uy * r * 3 + r * 0.4 };
  }

  // A player's spot, or a question mark for one without (their log has none).
  protected spotOf(id: number): string {
    return (this.spots() as Partial<Spots>)[id] ?? '?';
  }
}
