import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { MarketItem } from '@everise/core/api-types';
import { API_URL } from '@everise/core/http-client';
import { MarketSearchStore, iconUrl } from '@everise/market/data-access';
import { FieldComponent, InputComponent } from '@everise/ui/components';

// A new alert's item: a search by name, then the one picked. Reads the
// page's MarketSearchStore.
@Component({
  selector: 'cdt-market-alert-item',
  templateUrl: './market-alert-item.component.html',
  styleUrls: ['../item-search.scss', './market-alert-item.component.scss'],
  imports: [FieldComponent, InputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MarketAlertItemComponent {
  readonly item = input<MarketItem | null>(null);
  readonly picked = output<MarketItem>();

  protected readonly search = inject(MarketSearchStore);
  private readonly apiUrl = inject(API_URL);
  private readonly searchField = viewChild('field', { read: ElementRef<HTMLInputElement> });

  // What the search found, for screen readers.
  protected readonly found = computed(() => {
    switch (this.search.state()) {
      case 'searching':
        return 'Searching…';
      case 'done': {
        const count = this.search.results().length;
        return count ? `${count} item${count === 1 ? '' : 's'} found.` : NOTHING_FOUND;
      }
      case 'error':
        return this.search.error();
      default:
        return '';
    }
  });
  protected readonly nothingFound = NOTHING_FOUND;

  protected icon(item: MarketItem) {
    return iconUrl(this.apiUrl, item.icon);
  }

  // Picks the item and empties the search, keeping the focus in it.
  protected pick(item: MarketItem) {
    this.picked.emit(item);
    this.search.search('');
    const field = this.searchField()?.nativeElement;
    if (field) {
      field.value = '';
      field.focus();
    }
  }
}

const NOTHING_FOUND = 'No item the market board sells has that name.';
