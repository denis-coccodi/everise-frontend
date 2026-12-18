import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '@everise/core/http-client';
import { MarketAlertsStore } from './market-alerts.store';

const REGIONS = { defaultRegion: 'europe', homeWorld: 'Odin', historyStart: '2022-10-01', regions: [] };

describe('MarketAlertsStore', () => {
  function setUp() {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: '' },
        MarketAlertsStore,
      ],
    });
    return { store: TestBed.inject(MarketAlertsStore), http: TestBed.inject(HttpTestingController) };
  }

  it("says when the alerts can't be read, and reads them again on asking", () => {
    const { store, http } = setUp();

    http
      .expectOne('/market/alerts')
      .flush(
        { errors: { body: ['Something went wrong. Try again in a minute.'] } },
        { status: 500, statusText: 'Server Error' },
      );
    http.match('/market/regions');
    expect(store.loadState()).toBe('error');
    expect(store.loadError()).toBe('Something went wrong. Try again in a minute.');

    store.load();
    http.expectOne('/market/alerts').flush({ alerts: [], limits: { alerts: 5, places: 10 } });
    http.expectOne('/market/regions').flush(REGIONS);
    expect(store.loadState()).toBe('loaded');
    expect(store.canAdd()).toBe(true);
  });

  it('keeps the form open with the reason when saving fails', () => {
    const { store, http } = setUp();
    http.expectOne('/market/alerts').flush({ alerts: [], limits: { alerts: 5, places: 10 } });
    http.expectOne('/market/regions').flush(REGIONS);

    store.edit('new');
    store.save({ item: 5111, settings: { maxPrice: 100, quality: 'all', places: [], email: false } });
    http
      .expectOne('/market/alerts')
      .flush(
        { errors: { body: ['Pick at least one place to look.'] } },
        { status: 422, statusText: 'Unprocessable Content' },
      );

    expect(store.editing()).toBe('new');
    expect(store.saving()).toBe(false);
    expect(store.saveError()).toBe('Pick at least one place to look.');
  });
});
