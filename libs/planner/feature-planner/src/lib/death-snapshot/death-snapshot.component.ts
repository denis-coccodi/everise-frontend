import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PullSnapshot, Spots, pullClock } from '@everise/planner/data-access';

// Where everyone stood when a player died, drawn from the log's positions
// (top-down, north up, square around where players stood in the pull): a dot
// a player, the one who died marked; players standing together share one
// label ("M1 H1"). The caption names the spots the log has no position for
// then: often who was out of place. Next to the strategy's picture, to compare.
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

  // A square around where players stood, so the arena isn't stretched.
  protected readonly area = computed(() => {
    const { minX, maxX, minY, maxY } = this.snapshot().bounds;
    const side = Math.max(maxX - minX, maxY - minY);
    return { x: (minX + maxX - side) / 2, y: (minY + maxY - side) / 2, side };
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
  protected readonly label = computed(() => {
    const n = this.snapshot().players.length;
    const missing = this.unplaced() ? ` No position then for ${this.unplaced()}.` : '';
    return `Where everyone stood at ${this.time()}, from the log: ${n} ${n === 1 ? 'player' : 'players'} placed.${missing}`;
  });

  // A player's spot, or a question mark for one without (their log has none).
  protected spotOf(id: number): string {
    return (this.spots() as Partial<Spots>)[id] ?? '?';
  }
}
