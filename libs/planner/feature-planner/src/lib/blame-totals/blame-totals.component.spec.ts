import { TestBed } from '@angular/core/testing';
import { AuthStore } from '@everise/auth/data-access';
import { CODE, click, pullTimeline, renderPull } from '../planner-page-testing';

// The report has two pulls of Vamp Fatale (2, a wipe, and 3, the kill, open) and an Extreme kill of another fight.
describe('BlameTotalsComponent', () => {
  beforeEach(() => {
    localStorage.removeItem(`planner.spots.${CODE}`);
    localStorage.removeItem('planner.strategy.m9s');
  });

  const button = (page: HTMLElement) =>
    [...page.querySelectorAll<HTMLButtonElement>('cdt-planner-blame-totals button')].find((b) =>
      b.textContent?.includes('Count blames'),
    );

  it("reads the fight's other pulls on a button, then lists each player's blames, in all and per pull", async () => {
    const rendered = await renderPull();
    const { page, http } = rendered;
    const start = button(page);
    expect(start?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Count blames over all 2 pulls of Vamp Fatale');

    click(rendered, start as HTMLButtonElement);
    // The open pull is already read: only the wipe is asked for.
    expect(page.querySelector('cdt-planner-blame-totals [role=status]')?.textContent).toContain('Reading pull');
    http.expectOne(`/planner/reports/${CODE}/pulls/2`).flush({ ...pullTimeline(), pullId: 2, deaths: [] });
    await rendered.settle();

    const table = page.querySelector('cdt-planner-blame-totals table');
    expect(table?.querySelector('caption')?.textContent?.trim()).toBe('Blamed over all 2 pulls of Vamp Fatale');
    const rows = [...(table?.querySelectorAll('tbody tr') ?? [])].map((r) =>
      [...r.querySelectorAll('th, td')].map((c) => c.textContent?.trim()),
    );
    // Both were in both pulls, the wipe without deaths: per pull is half of each one's blames.
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row[1]).toBe('2');
      expect(row[3]).toBe((Number(row[2]) / 2).toFixed(2));
    }
    expect(page.querySelector('cdt-planner-blame-totals .note')?.textContent).toContain('Per pull');
  });

  it('keeps the count after a spot changes, saying so, and counts again on a button', async () => {
    const rendered = await renderPull();
    const { page, http, fixture } = rendered;
    click(rendered, button(page) as HTMLButtonElement);
    http.expectOne(`/planner/reports/${CODE}/pulls/2`).flush({ ...pullTimeline(), pullId: 2, deaths: [] });
    await rendered.settle();
    const again = () =>
      [...page.querySelectorAll<HTMLButtonElement>('cdt-planner-blame-totals button')].find((b) =>
        b.textContent?.includes('Count again'),
      );
    expect(again()).toBeUndefined();

    const select = page.querySelector<HTMLSelectElement>('#planner-spot-1');
    if (!select) throw new Error('no dropdown');
    select.value = 'OT';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    // The pulls' timelines weren't kept: the old count stays, marked, until it's counted again.
    expect(page.querySelectorAll('cdt-planner-blame-totals tbody tr')).toHaveLength(2);
    expect(page.querySelector('cdt-planner-blame-totals')?.textContent).toContain(
      'Counted with another strategy or other spots than these.',
    );
    click(rendered, again() as HTMLButtonElement);
    http.expectOne(`/planner/reports/${CODE}/pulls/2`).flush({ ...pullTimeline(), pullId: 2, deaths: [] });
    await rendered.settle();
    expect(again()).toBeUndefined();
    expect(page.querySelectorAll('cdt-planner-blame-totals tbody tr')).toHaveLength(2);
  });

  it("leaves out a pull that couldn't be read, and says so", async () => {
    const rendered = await renderPull();
    click(rendered, button(rendered.page) as HTMLButtonElement);
    rendered.http
      .expectOne(`/planner/reports/${CODE}/pulls/2`)
      .flush({ errors: { body: ['gone'] } }, { status: 404, statusText: 'Not Found' });
    await rendered.settle();

    const rows = rendered.page.querySelectorAll('cdt-planner-blame-totals tbody tr');
    expect(rows[0].querySelectorAll('td')[0].textContent?.trim()).toBe('1');
    expect(rendered.page.querySelector('cdt-planner-blame-totals .note')?.textContent).toContain(
      "1 pull couldn't be read and is left out.",
    );
  });

  it('tells a guest that members can count them', async () => {
    const rendered = await renderPull();
    // Asked who's signed in, the app hears nobody is.
    TestBed.inject(AuthStore).getUser();
    rendered.http
      .expectOne('/user')
      .flush({ errors: { body: ['Sign in'] } }, { status: 401, statusText: 'Unauthorized' });
    await rendered.settle();

    expect(button(rendered.page)).toBeUndefined();
    expect(rendered.page.querySelector('cdt-planner-blame-totals .note')?.textContent).toContain('Signed in');
  });

  it('says nothing of signing in while that is still being checked', async () => {
    const rendered = await renderPull();
    TestBed.inject(AuthStore).getUser();
    await rendered.settle();

    expect(button(rendered.page)).toBeUndefined();
    expect(rendered.page.querySelector('cdt-planner-blame-totals .note')).toBeNull();
    rendered.http
      .expectOne('/user')
      .flush({ errors: { body: ['Sign in'] } }, { status: 401, statusText: 'Unauthorized' });
  });
});
