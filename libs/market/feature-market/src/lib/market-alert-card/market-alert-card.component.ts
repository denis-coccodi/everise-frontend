import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MarketAlert } from '@everise/core/api-types';
import { API_URL } from '@everise/core/http-client';
import { MarketAlertsStore, iconUrl } from '@everise/market/data-access';
import { ButtonComponent } from '@everise/ui/components';

const QUALITIES: Record<MarketAlert['quality'], string> = {
  all: 'any quality',
  nq: 'normal quality',
  hq: 'high quality',
};

// One alert: its item and price, where it looks, and whether it went off
// (then it waits for the price to go back above), with Change and Delete.
// Reads the page's MarketAlertsStore.
@Component({
  selector: 'cdt-market-alert-card',
  templateUrl: './market-alert-card.component.html',
  styleUrl: './market-alert-card.component.scss',
  imports: [ButtonComponent, DatePipe, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MarketAlertCardComponent {
  readonly alert = input.required<MarketAlert>();

  protected readonly store = inject(MarketAlertsStore);
  private readonly apiUrl = inject(API_URL);

  protected readonly icon = computed(() => iconUrl(this.apiUrl, this.alert().item.icon));
  protected readonly quality = computed(() => QUALITIES[this.alert().quality]);
  // Its places in words: "Europe, Light, Gilgamesh".
  protected readonly places = computed(() =>
    this.alert()
      .places.map((place) =>
        place.type === 'region'
          ? (this.store.regions().find((region) => region.id === place.name)?.name ?? place.name)
          : place.name,
      )
      .join(', '),
  );
  // The world that set it off, by name.
  protected readonly hitWorld = computed(() => {
    const id = this.alert().lastHit?.world;
    for (const region of this.store.regions()) {
      for (const dc of region.dataCentres) {
        const world = dc.worlds.find((w) => w.id === id);
        if (world) return world.name;
      }
    }
    return '';
  });
}
