import { TestBed } from '@angular/core/testing';
import type { PullSnapshot } from '@everise/planner/data-access';
import { DeathSnapshotComponent } from './death-snapshot.component';

describe('DeathSnapshotComponent', () => {
  const shot = (extra: Partial<PullSnapshot> = {}): PullSnapshot => ({
    at: 126_000,
    centre: { x: 100, y: 100 },
    half: 16,
    players: [
      { id: 1, x: 95, y: 100 },
      { id: 2, x: 110, y: 104 },
    ],
    enemies: [],
    north: null,
    ...extra,
  });
  const render = (snapshot: PullSnapshot, spots: Record<number, string> = { 1: 'MT', 2: 'H2' }, died = 2) => {
    const fixture = TestBed.createComponent(DeathSnapshotComponent);
    fixture.componentRef.setInput('snapshot', snapshot);
    fixture.componentRef.setInput('spots', spots);
    fixture.componentRef.setInput('died', died);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };
  const caption = (page: HTMLElement) => page.querySelector('.caption')?.textContent?.replace(/\s+/g, ' ').trim();

  it("draws a dot a player where the log has them, labelled with their spot, the one who died marked, around the arena's centre", () => {
    const page = render(shot());
    const dots = [...page.querySelectorAll('circle.dot')];
    expect(dots.map((d) => [d.getAttribute('cx'), d.getAttribute('cy')])).toEqual([
      ['95', '100'],
      ['110', '104'],
    ]);
    expect(dots.map((d) => d.classList.contains('died'))).toEqual([false, true]);
    expect([...page.querySelectorAll('text.spot')].map((t) => t.textContent?.trim())).toEqual(['MT', 'H2']);
    expect(page.querySelector('svg')?.getAttribute('viewBox')).toBe('84 84 32 32');
  });

  it('gives players standing together one label, and names the spots without a position', () => {
    const page = render(
      shot({
        players: [
          { id: 1, x: 95, y: 100 },
          { id: 2, x: 95.5, y: 100 },
        ],
      }),
      { 1: 'M1', 2: 'H1', 3: 'R2' },
      1,
    );
    expect([...page.querySelectorAll('text.spot')].map((t) => t.textContent?.trim())).toEqual(['M1 H1']);
    expect(caption(page)).toBe('As the log has it, at 2:06, north up. No position then for R2.');
  });

  it("draws the enemies that cast then by name, and says when it's turned to the mechanic's new north", () => {
    const page = render(
      shot({
        enemies: [
          { name: 'Violent Burst', boss: false, x: 100, y: 89 },
          { name: 'Burst', boss: false, x: 108, y: 94 },
          { name: 'Enuo', boss: true, x: 100, y: 100 },
        ],
        north: 'Violent Burst',
      }),
    );
    const rings = [...page.querySelectorAll('circle.enemy')];
    expect(rings.map((r) => [r.classList.contains('north'), r.classList.contains('boss')])).toEqual([
      [true, false],
      [false, false],
      [false, true],
    ]);
    expect([...page.querySelectorAll('text.enemy-name')].map((t) => t.textContent?.trim())).toEqual([
      'Violent Burst',
      'Burst',
    ]);
    expect(caption(page)).toBe(
      "As the log has it, at 2:06, turned so Violent Burst is at the top (the mechanic's new north).",
    );
    expect(page.querySelector('svg')?.getAttribute('aria-label')).toBe(
      "Where everyone stood at 2:06, from the log, turned so Violent Burst is at the top (the mechanic's new north): 2 players placed, 2 enemies as they cast.",
    );
  });

  it('rings the players not where the strategy puts their spot', () => {
    const fixture = TestBed.createComponent(DeathSnapshotComponent);
    fixture.componentRef.setInput('snapshot', shot());
    fixture.componentRef.setInput('spots', { 1: 'MT', 2: 'H2' });
    fixture.componentRef.setInput('died', 2);
    fixture.componentRef.setInput('off', [1]);
    fixture.detectChanges();
    const dots = [...(fixture.nativeElement as HTMLElement).querySelectorAll('circle.dot')];
    expect(dots.map((d) => d.classList.contains('off'))).toEqual([true, false]);
  });

  it('is named for screen readers, with when it shows', () => {
    const page = render(shot());
    expect(page.querySelector('svg')?.getAttribute('aria-label')).toBe(
      'Where everyone stood at 2:06, from the log, north up: 2 players placed.',
    );
  });
});
