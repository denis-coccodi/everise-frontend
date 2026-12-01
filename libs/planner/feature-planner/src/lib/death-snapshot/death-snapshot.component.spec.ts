import { TestBed } from '@angular/core/testing';
import { DeathSnapshotComponent } from './death-snapshot.component';

describe('DeathSnapshotComponent', () => {
  const render = () => {
    const fixture = TestBed.createComponent(DeathSnapshotComponent);
    fixture.componentRef.setInput('snapshot', {
      at: 126_000,
      bounds: { minX: 87, maxX: 113, minY: 97, maxY: 107 },
      players: [
        { id: 1, x: 95, y: 100 },
        { id: 2, x: 110, y: 104 },
      ],
    });
    fixture.componentRef.setInput('spots', { 1: 'MT', 2: 'H2' });
    fixture.componentRef.setInput('died', 2);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('draws a dot a player at where the log has them, labelled with their spot, the one who died marked', () => {
    const page = render();
    const dots = [...page.querySelectorAll('circle')];
    expect(dots.map((d) => [d.getAttribute('cx'), d.getAttribute('cy')])).toEqual([
      ['95', '100'],
      ['110', '104'],
    ]);
    expect(dots.map((d) => d.classList.contains('died'))).toEqual([false, true]);
    expect([...page.querySelectorAll('text')].map((t) => t.textContent?.trim())).toEqual(['MT', 'H2']);
  });

  it('gives players standing together one label, and names the spots without a position', () => {
    const fixture = TestBed.createComponent(DeathSnapshotComponent);
    fixture.componentRef.setInput('snapshot', {
      at: 126_000,
      bounds: { minX: 87, maxX: 113, minY: 97, maxY: 107 },
      players: [
        { id: 1, x: 95, y: 100 },
        { id: 2, x: 95.5, y: 100 },
      ],
    });
    fixture.componentRef.setInput('spots', { 1: 'M1', 2: 'H1', 3: 'R2' });
    fixture.componentRef.setInput('died', 1);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect([...page.querySelectorAll('text')].map((t) => t.textContent?.trim())).toEqual(['M1 H1']);
    expect(page.querySelector('.caption')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'As the log has it, at 2:06. No position then for R2.',
    );
  });

  it('is named for screen readers, with when it shows', () => {
    const page = render();
    expect(page.querySelector('svg')?.getAttribute('aria-label')).toBe(
      'Where everyone stood at 2:06, from the log: 2 players placed.',
    );
    expect(page.querySelector('.caption')?.textContent?.trim()).toBe('As the log has it, at 2:06.');
  });
});
