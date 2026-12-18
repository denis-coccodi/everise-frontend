import { HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import {
  MarketAlertResponse,
  MarketAlertSettings,
  MarketAlerts,
  MarketHistory,
  MarketItemResponse,
  MarketItemsResponse,
  MarketListings,
  MarketQuality,
  MarketRegions,
  NewMarketAlert,
} from '@everise/core/api-types';
import { ApiService } from '@everise/core/http-client';

@Service()
export class MarketService {
  private readonly api = inject(ApiService);

  // The regions, their data centres and worlds.
  regions() {
    return this.api.get<MarketRegions>('/market/regions');
  }

  // Items the market board sells whose name has `text`.
  search(text: string) {
    return this.api.get<MarketItemsResponse>('/market/items', new HttpParams().set('search', text));
  }

  // The item with this id (a link's).
  item(id: number) {
    return this.api.get<MarketItemResponse>(`/market/items/${id}`);
  }

  // The item's prices a day on each world of a region, from `from` to `to`
  // (YYYY-MM-DD; none: to today).
  history(region: string, item: number, quality: MarketQuality, from: string, to: string | null = null) {
    const params = new HttpParams().set('region', region).set('item', item).set('quality', quality).set('from', from);
    return this.api.get<MarketHistory>('/market/history', to ? params.set('to', to) : params);
  }

  // The item's cheapest listings now on the worlds of a region.
  listings(region: string, item: number, quality: MarketQuality) {
    return this.api.get<MarketListings>(
      '/market/listings',
      new HttpParams().set('region', region).set('item', item).set('quality', quality),
    );
  }

  // The member's market alerts, and how many they may keep.
  alerts() {
    return this.api.get<MarketAlerts>('/market/alerts');
  }

  addAlert(alert: NewMarketAlert['alert']) {
    return this.api.post<MarketAlertResponse, NewMarketAlert>('/market/alerts', { alert });
  }

  // New settings re-arm the alert.
  updateAlert(id: string, alert: MarketAlertSettings) {
    return this.api.put<MarketAlertResponse, { alert: MarketAlertSettings }>(`/market/alerts/${id}`, { alert });
  }

  deleteAlert(id: string) {
    return this.api.delete<void>(`/market/alerts/${id}`);
  }
}

// An item's icon.
export function iconUrl(apiUrl: string, icon: number) {
  return `${apiUrl}/market/icons/${icon}`;
}
