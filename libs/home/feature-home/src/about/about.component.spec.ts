import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthStore } from '@everise/auth/data-access';
import { AboutComponent } from './about.component';
import { ABOUT_PARTS } from './about-content';

describe('AboutComponent', () => {
  async function render(loggedIn: boolean, checked = true, planner = false) {
    TestBed.configureTestingModule({
      imports: [AboutComponent],
      providers: [
        provideRouter([]),
        { provide: AuthStore, useValue: { loggedIn: signal(loggedIn), getUserLoaded: signal(checked) } },
      ],
    });
    const fixture = TestBed.createComponent(AboutComponent);
    fixture.componentRef.setInput('planner', planner);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('says who the free company is, and links each part of the site, marking the members-only ones', async () => {
    const page = await render(false);

    expect(page.querySelector('h1')?.textContent).toContain('About everise');
    expect(page.querySelector('cdt-banner .intro')?.textContent).toContain('social free company');
    const cards = [...page.querySelectorAll('.parts li')];
    expect(cards).toHaveLength(ABOUT_PARTS.filter((part) => !part.feature).length);
    expect(page.querySelector('a[href="/planner"]')).toBeNull();
    const market = cards.find((card) => card.querySelector('a[href="/market-history"]'));
    expect(market?.querySelector('.members')?.textContent).toBe('Members');
    const finder = cards.find((card) => card.querySelector('a[href="/party-finder"]'));
    expect(finder?.querySelector('.members')).toBeNull();
  });

  it('asks guests to sign up', async () => {
    expect((await render(false)).querySelector('.open a[href="/register"]')).not.toBeNull();
  });

  it("doesn't ask members to sign up", async () => {
    expect((await render(true)).querySelector('.open a[href="/register"]')).toBeNull();
  });

  it("doesn't flash the sign-up link at members while the session check runs", async () => {
    expect((await render(false, false)).querySelector('.open a[href="/register"]')).toBeNull();
  });

  it('shows the fight planner first, across the grid, where it is switched on', async () => {
    const page = await render(false, true, true);

    const first = page.querySelector('.parts li');
    expect(first?.classList).toContain('featured');
    expect(first?.querySelector('a')?.getAttribute('href')).toBe('/planner');
    expect(first?.textContent).toContain('whose mistake it was');
  });
});
