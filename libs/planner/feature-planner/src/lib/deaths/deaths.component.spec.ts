import { pullTimeline, renderPull } from '../planner-page-testing';

const SPOTS_KEY = 'planner.spots.aBcD1234eFgH5678';

describe('DeathsComponent', () => {
  beforeEach(() => {
    localStorage.removeItem('planner.deaths');
    localStorage.removeItem(SPOTS_KEY);
    localStorage.removeItem('planner.strategy.m9s');
  });

  it("lists the pull's deaths as played, with why and who is to blame", async () => {
    const { page } = await renderPull();
    const toggle = page.querySelector('#planner-deaths-heading button');
    expect(toggle?.textContent?.trim()).toBe('Deaths in this pull (1)');
    expect(toggle?.getAttribute('aria-expanded')).toBe('true');

    const deaths = [...page.querySelectorAll('#planner-deaths .death')];
    expect(deaths).toHaveLength(1);
    expect(deaths[0].querySelector('.time')?.textContent).toBe('3:20');
    // Their name, job and spot.
    expect(deaths[0].querySelector('.who')?.textContent).toBe('Heal Main (SCH, H1)');
    expect(deaths[0].querySelector('.reason')?.textContent?.trim()).toBeTruthy();
    expect(deaths[0].querySelector('.blame')?.textContent).toContain('To blame');
  });

  it('names who was already dead when a player died, with their job and spot', async () => {
    const timeline = pullTimeline();
    // The tank dies at 1:40, never raised; the scholar at 3:20.
    const { page } = await renderPull({
      ...timeline,
      deaths: [{ at: 100_000, player: 1, action: null, source: null }, ...timeline.deaths],
    });
    const deaths = [...page.querySelectorAll('#planner-deaths .death')];

    expect(deaths[0].querySelector('.dead')).toBeNull();
    expect(deaths[1].querySelector('.dead')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Already dead Tank Main (PLD, MT)',
    );
  });

  it('says when nobody died', async () => {
    const { page } = await renderPull({ ...pullTimeline(), deaths: [] });
    expect(page.querySelector('#planner-deaths .tally')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'In this pull Nobody',
    );
    expect(page.querySelector('#planner-deaths-heading button')?.textContent?.trim()).toBe('Deaths in this pull (0)');
    expect(page.querySelector('#planner-deaths .note')?.textContent?.trim()).toBe('Nobody died in this pull.');
  });

  it('folds away, and remembers it', async () => {
    const { page, fixture } = await renderPull();
    const toggle = page.querySelector('#planner-deaths-heading button') as HTMLButtonElement;

    toggle.click();
    fixture.detectChanges();

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(page.querySelector('#planner-deaths .death')).toBeNull();
    expect(localStorage.getItem('planner.deaths')).toBe('closed');
  });

  it("keeps the spots a player changes for the report, and gives the log's back", async () => {
    const { page, fixture } = await renderPull();
    const spot = () => page.querySelector<HTMLSelectElement>('#planner-spot-1');
    expect(spot()?.value).toBe('MT');

    const select = spot();
    if (!select) throw new Error('no dropdown');
    select.value = 'OT';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(JSON.parse(localStorage.getItem(SPOTS_KEY) ?? '{}')).toEqual({ 1: 'OT' });

    const reset = [...page.querySelectorAll<HTMLButtonElement>('#planner-deaths button')].find((b) =>
      b.textContent?.includes('Use the spots from the log'),
    );
    reset?.click();
    fixture.detectChanges();
    expect(localStorage.getItem(SPOTS_KEY)).toBeNull();
    expect(spot()?.value).toBe('MT');
  });

  it("shows what the strategy says of each death's mechanic for their spot, with its picture", async () => {
    const { page } = await renderPull();
    const guide = page.querySelector('#planner-deaths .death .guide');

    expect(guide?.textContent).toContain('Killer Voice');
    expect(guide?.textContent).toContain('Raidwide');
    expect(guide?.textContent).toContain('Shield the party');
    const picture = guide?.querySelector('img');
    expect(picture?.getAttribute('src')).toMatch(/\/planner\/pictures\/m9s\/killer-voice\.webp$/);
    expect(picture?.getAttribute('alt')).toBe('Killer Voice');
  });

  it('follows the strategy picked, and keeps it for the fight', async () => {
    const { page, fixture } = await renderPull();
    const select = page.querySelector<HTMLSelectElement>('#planner-strategy');
    if (!select) throw new Error('no strategy dropdown');
    expect([...select.options].map((o) => o.value)).toEqual(['hector', 'toxic']);

    select.value = 'toxic';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(page.querySelector('#planner-deaths .guide')?.textContent).toContain('Stand north');
    expect(localStorage.getItem('planner.strategy.m9s')).toBe('toxic');
  });

  it('draws where everyone stood when the hit that killed them landed, from the log, beside the strategy', async () => {
    const timeline = pullTimeline();
    // Every hit with where they stood.
    const placed = {
      ...timeline,
      damage: timeline.damage.map((h, i) => ({ ...h, position: { x: 95 + i, y: 100 } })),
    };
    const { page } = await renderPull(placed);
    const map = page.querySelector('#planner-deaths .compare cdt-planner-death-snapshot svg');

    expect(map?.getAttribute('aria-label')).toContain('Where everyone stood at 3:20, from the log, north up');
    expect(map?.querySelector('circle.died')).not.toBeNull();
  });

  it("isn't shown for a fight wtfdig doesn't cover: blame needs a strategy", async () => {
    const { page } = await renderPull(undefined, undefined, false);

    expect(page.querySelector('#planner-deaths-heading')).toBeNull();
  });
  it('puts who was blamed above the deaths, which scroll in a region of their own', async () => {
    const { page } = await renderPull();
    const section = page.querySelector('#planner-deaths');
    const order = [...(section?.querySelectorAll('.tally, cdt-planner-blame-totals, .scroller') ?? [])].map((e) =>
      e.classList.contains('tally') ? 'tally' : e.classList.contains('scroller') ? 'list' : 'totals',
    );
    expect(order).toEqual(['tally', 'totals', 'list']);
    expect(section?.querySelector('#planner-blamed')?.textContent).toBe('Who was blamed');
    expect(section?.querySelector('.tally')?.textContent).toContain('In this pull');
    const list = section?.querySelector('.scroller');
    expect(list?.getAttribute('role')).toBe('region');
    expect(list?.querySelector('.death')).not.toBeNull();
  });
});
