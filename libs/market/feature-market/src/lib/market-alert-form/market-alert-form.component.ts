import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormField, FormRoot, form, max, min, required } from '@angular/forms/signals';
import { MarketAlert, MarketAlertPlace, MarketItem, MarketQuality } from '@everise/core/api-types';
import { InputErrorsComponent } from '@everise/core/forms';
import { MarketAlertsStore } from '@everise/market/data-access';
import {
  ButtonComponent,
  CheckboxComponent,
  FieldComponent,
  InputComponent,
  MessageComponent,
} from '@everise/ui/components';
import { MarketAlertItemComponent } from '../market-alert-item/market-alert-item.component';
import { MarketAlertPlacesComponent } from '../market-alert-places/market-alert-places.component';

// The most gil a character can hold: no listing costs more.
const MAX_GIL = 999_999_999;

// Adding an alert (`alert` unset: its item is searched for), or changing
// one: the most to pay per unit, the quality, where to look and whether to
// email too. Saving a change re-arms the alert. Reads the page's
// MarketAlertsStore.
@Component({
  selector: 'cdt-market-alert-form',
  templateUrl: './market-alert-form.component.html',
  styleUrl: './market-alert-form.component.scss',
  imports: [
    ButtonComponent,
    CheckboxComponent,
    FieldComponent,
    FormField,
    FormRoot,
    InputComponent,
    InputErrorsComponent,
    MarketAlertItemComponent,
    MarketAlertPlacesComponent,
    MessageComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MarketAlertFormComponent {
  readonly alert = input<MarketAlert | null>(null);

  protected readonly store = inject(MarketAlertsStore);

  protected readonly item = signal<MarketItem | null>(null);
  protected readonly places = signal<MarketAlertPlace[]>([]);
  protected readonly email = signal(false);
  private readonly model = signal<{ maxPrice: number; quality: MarketQuality }>({ maxPrice: 0, quality: 'all' });
  protected readonly form = form(
    this.model,
    (path) => {
      required(path.maxPrice);
      min(path.maxPrice, 1);
      max(path.maxPrice, MAX_GIL);
    },
    { submission: { action: async () => this.save() } },
  );

  // Whether the item comes in high quality: the alert's, or the one picked.
  protected readonly canBeHq = computed(() => (this.alert()?.item ?? this.item())?.canBeHq ?? false);
  protected readonly maxPlaces = computed(() => this.store.limits()?.places ?? 0);
  protected readonly ready = computed(
    () =>
      (this.alert() !== null || this.item() !== null) &&
      this.places().length > 0 &&
      this.places().length <= this.maxPlaces() &&
      !this.form().invalid(),
  );

  constructor() {
    // Fills the form from the alert being changed.
    effect(() => {
      const alert = this.alert();
      if (!alert) return;
      this.model.set({ maxPrice: alert.maxPrice, quality: alert.quality });
      this.places.set(alert.places);
      this.email.set(alert.email);
    });
  }

  protected pick(item: MarketItem) {
    this.item.set(item);
    if (!item.canBeHq && this.model().quality === 'hq') {
      this.model.update((model) => ({ ...model, quality: 'all' }));
    }
  }

  private save() {
    if (!this.ready()) return;
    const settings = { ...this.model(), places: this.places(), email: this.email() };
    const alert = this.alert();
    const item = this.item();
    if (alert) this.store.save({ id: alert.id, settings });
    else if (item) this.store.save({ item: item.id, settings });
  }
}
