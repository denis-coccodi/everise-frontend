import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { MarketAlertPlace, MarketRegion } from '@everise/core/api-types';
import { CheckboxComponent } from '@everise/ui/components';

// Where an alert looks: whole regions, data centres or single worlds, in
// any mix (members can travel between them), up to `max` (past it, a
// warning). A region opens to show its data centres and worlds.
@Component({
  selector: 'cdt-market-alert-places',
  templateUrl: './market-alert-places.component.html',
  styleUrl: './market-alert-places.component.scss',
  imports: [CheckboxComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MarketAlertPlacesComponent {
  readonly regions = input.required<MarketRegion[]>();
  readonly max = input.required<number>();
  readonly places = model<MarketAlertPlace[]>([]);

  // More places than an alert may have: the form won't save.
  protected readonly over = computed(() => this.places().length > this.max());

  protected has(type: MarketAlertPlace['type'], name: string) {
    return this.places().some((place) => place.type === type && place.name === name);
  }

  // How many of the places picked are in the region.
  protected countIn(region: MarketRegion) {
    return this.places().filter(
      (place) =>
        (place.type === 'region' && place.name === region.id) ||
        region.dataCentres.some(
          (dc) =>
            (place.type === 'data-centre' && place.name === dc.name) ||
            (place.type === 'world' && dc.worlds.some((world) => world.name === place.name)),
        ),
    ).length;
  }

  protected toggle(type: MarketAlertPlace['type'], name: string, on: boolean) {
    const others = this.places().filter((place) => !(place.type === type && place.name === name));
    this.places.set(on ? [...others, { type, name }] : others);
  }
}
