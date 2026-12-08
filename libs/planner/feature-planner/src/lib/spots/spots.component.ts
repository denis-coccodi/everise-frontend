import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { SPOTS, Spot, Spots } from '@everise/planner/data-access';
import { ButtonComponent, FieldComponent, InputComponent, MessageComponent } from '@everise/ui/components';

// Each player's spot in the party (MT, OT, H1, H2, M1, M2, R1, R2), as the
// log suggests them, to change where it's wrong: the light parties a stack
// is judged by come from these.
@Component({
  selector: 'cdt-planner-spots',
  templateUrl: './spots.component.html',
  styleUrl: './spots.component.scss',
  imports: [ButtonComponent, FieldComponent, InputComponent, MessageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpotsComponent {
  readonly players = input.required<{ id: number; name: string }[]>();
  readonly spots = input.required<Spots>();
  // Changed from the log's.
  readonly edited = input(false);
  readonly picked = output<{ player: number; spot: Spot }>();
  // The log's spots asked back.
  readonly restored = output<void>();

  protected readonly options = SPOTS;
  // Two players in one spot: the light parties can't be right. Only this
  // pull's party counts: the spots kept for the report also hold players of
  // its other pulls.
  protected readonly shared = computed(() => {
    const spots = this.spots();
    const taken = this.players().map((p) => spots[p.id]);
    const twice = SPOTS.filter((s) => taken.filter((t) => t === s).length > 1);
    return twice.length ? `${twice.join(', ')} ${twice.length === 1 ? 'is' : 'are'} given to two players.` : '';
  });

  protected pick(player: number, value: string) {
    const spot = SPOTS.find((s) => s === value);
    if (spot) this.picked.emit({ player, spot });
  }
}
