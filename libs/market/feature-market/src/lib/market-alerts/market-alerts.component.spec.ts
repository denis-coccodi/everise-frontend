import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MarketAlert } from '@everise/core/api-types';
import { API_URL } from '@everise/core/http-client';
import { SEARCH_DELAY_MS } from '@everise/market/data-access';
import { ODIN, ORE, REGIONS } from '../market-page-testing';
import { MarketAlertsComponent } from './market-alerts.component';

const LIMITS = { alerts: 5, places: 10 };

const alert = (changes: Partial<MarketAlert> = {}): MarketAlert => ({
  id: 'a1',
  item: { id: ORE.id, name: ORE.name, icon: ORE.icon, canBeHq: false },
  maxPrice: 1500,
  quality: 'all',
  places: [{ type: 'data-centre', name: 'Light' }],
  email: false,
  paused: false,
  lastHit: null,
  createdAt: '2026-12-18T10:00:00.000Z',
  ...changes,
});

async function render(alerts: MarketAlert[] = []) {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '' }],
  });
  const http = TestBed.inject(HttpTestingController);
  const fixture = TestBed.createComponent(MarketAlertsComponent);
  fixture.detectChanges();
  http.expectOne('/market/alerts').flush({ alerts, limits: LIMITS });
  http.expectOne('/market/regions').flush(REGIONS);
  await fixture.whenStable();
  const page = fixture.nativeElement as HTMLElement;
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  const button = (text: string) =>
    [...page.querySelectorAll('button')].find((b) => b.textContent?.trim().startsWith(text)) as HTMLButtonElement;
  return { page, http, settle, button };
}

describe('MarketAlertsComponent', () => {
  afterEach(() => vi.useRealTimers());

  it("lists the member's alerts, how many of how many, and whether each went off", async () => {
    const hit = { at: '2026-12-18T11:30:00.000Z', price: 1250, quantity: 3, world: ODIN };
    const { page } = await render([alert(), alert({ id: 'a2', paused: true, lastHit: hit })]);

    expect(page.querySelector('.title-bar')?.textContent).toContain('Your alerts: 2 of 5');
    const cards = [...page.querySelectorAll('cdt-market-alert-card')].map((card) => card.textContent ?? '');
    expect(cards[0]).toContain('1,500 gil or less each');
    expect(cards[0]).toContain('Watching the market board.');
    expect(cards[1]).toContain('1,250 gil each (3) on Odin');
  });

  it('adds an alert: an item, a price and a place', async () => {
    const { page, http, settle, button } = await render();
    expect(page.textContent).toContain('No alerts yet.');

    vi.useFakeTimers();
    button('Add an alert').click();
    await settle();
    const search = page.querySelector<HTMLInputElement>('#market-alert-search')!;
    search.value = 'iron';
    search.dispatchEvent(new Event('input'));
    vi.advanceTimersByTime(SEARCH_DELAY_MS);
    http.expectOne((r) => r.url === '/market/items').flush({ items: [ORE] });
    vi.useRealTimers();
    await settle();
    button('Iron Ore').click();
    await settle();

    expect(button('Add the alert').disabled).toBe(true);
    const price = page.querySelector<HTMLInputElement>('#market-alert-price')!;
    price.value = '1500';
    price.dispatchEvent(new Event('input'));
    const light = [...page.querySelectorAll('cdt-checkbox')].find((box) => box.textContent?.includes('All of Light'));
    light!.querySelector('input')!.click();
    await settle();
    button('Add the alert').click();
    await settle();

    const req = http.expectOne('/market/alerts');
    expect(req.request.method).toBe('POST');
    expect(JSON.parse(req.request.body)).toEqual({
      alert: {
        item: ORE.id,
        maxPrice: 1500,
        quality: 'all',
        places: [{ type: 'data-centre', name: 'Light' }],
        email: false,
      },
    });
    req.flush({ alert: alert() });
    await settle();
    expect(page.querySelectorAll('cdt-market-alert-card')).toHaveLength(1);
    expect(page.querySelector('cdt-market-alert-form')).toBeNull();
  });

  it('changes an alert in place and deletes one', async () => {
    const { page, http, settle, button } = await render([alert()]);

    button('Change').click();
    await settle();
    expect(page.querySelector('cdt-market-alert-form')?.textContent).toContain('Alert for Iron Ore');
    expect(page.textContent).not.toContain('Add an alert');
    const price = page.querySelector<HTMLInputElement>('#market-alert-price')!;
    expect(price.value).toBe('1500');
    price.value = '900';
    price.dispatchEvent(new Event('input'));
    await settle();
    button('Save the alert').click();
    const put = http.expectOne('/market/alerts/a1');
    expect(put.request.method).toBe('PUT');
    expect(JSON.parse(put.request.body).alert.maxPrice).toBe(900);
    put.flush({ alert: alert({ maxPrice: 900 }) });
    await settle();
    expect(page.querySelector('cdt-market-alert-card')?.textContent).toContain('900 gil or less each');

    button('Delete').click();
    const del = http.expectOne('/market/alerts/a1');
    expect(del.request.method).toBe('DELETE');
    del.flush(null);
    await settle();
    expect(page.querySelector('cdt-market-alert-card')).toBeNull();
  });

  it('offers no more alerts at the limit', async () => {
    const { page } = await render(['a', 'b', 'c', 'd', 'e'].map((id) => alert({ id })));

    expect(page.textContent).toContain("That's the most alerts you can keep.");
    expect([...page.querySelectorAll('button')].some((b) => b.textContent?.includes('Add an alert'))).toBe(false);
  });
});
