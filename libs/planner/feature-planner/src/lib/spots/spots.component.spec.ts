import { TestBed } from '@angular/core/testing';
import { SpotsComponent } from './spots.component';

describe('SpotsComponent', () => {
  const render = (spots: Record<number, 'MT' | 'H1' | 'H2'>) => {
    const fixture = TestBed.createComponent(SpotsComponent);
    fixture.componentRef.setInput('players', [
      { id: 1, name: 'Tank Main (PLD)' },
      { id: 2, name: 'Heal Main (SCH)' },
    ]);
    fixture.componentRef.setInput('spots', spots);
    fixture.detectChanges();
    return fixture;
  };

  it('gives each player a labelled dropdown set to their spot', () => {
    const page = render({ 1: 'MT', 2: 'H2' }).nativeElement as HTMLElement;
    const select = page.querySelector<HTMLSelectElement>('#planner-spot-2');
    expect(page.querySelector('label[for=planner-spot-2]')?.textContent?.trim()).toBe('Heal Main (SCH)');
    expect(select?.value).toBe('H2');
    expect([...(select?.options ?? [])].map((o) => o.value)).toEqual(['MT', 'OT', 'H1', 'H2', 'M1', 'M2', 'R1', 'R2']);
  });

  it('tells which spot was picked', () => {
    const fixture = render({ 1: 'MT', 2: 'H2' });
    const picked: unknown[] = [];
    fixture.componentInstance.picked.subscribe((p) => picked.push(p));
    const select = (fixture.nativeElement as HTMLElement).querySelector<HTMLSelectElement>('#planner-spot-2');
    if (!select) throw new Error('no dropdown');
    select.value = 'H1';
    select.dispatchEvent(new Event('change'));
    expect(picked).toEqual([{ player: 2, spot: 'H1' }]);
  });

  it('warns when two players share a spot', () => {
    const page = render({ 1: 'MT', 2: 'MT' }).nativeElement as HTMLElement;
    expect(page.querySelector('cdt-message')?.textContent).toContain('MT is given to two players.');
  });

  it('counts only the players in this pull, not those of the report kept from its other pulls', () => {
    // Player 3 was in another pull of the report, kept at MT.
    const page = render({ 1: 'MT', 2: 'H2', 3: 'MT' }).nativeElement as HTMLElement;
    expect(page.querySelector('cdt-message')?.textContent?.trim()).toBe('');
  });
});
