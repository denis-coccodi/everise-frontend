import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { LodestoneCharacter } from '@everise/core/api-types';
import { API_URL } from '@everise/core/http-client';
import { CharacterComponent } from './character.component';

const rose: LodestoneCharacter = {
  id: '63134759',
  url: 'https://eu.finalfantasyxiv.com/lodestone/character/63134759/',
  name: "Ro'se Rya",
  world: 'Odin',
  dataCentre: 'Light',
  title: 'The Fresh',
  portrait: 'https://img2.finalfantasyxiv.com/f/63134759l0.jpg',
  face: 'https://img2.finalfantasyxiv.com/f/63134759c0.jpg',
  race: "Miqo'te",
  clan: 'Seeker of the Sun',
  gender: '♀',
  nameday: '12th Sun of the 2nd Umbral Moon',
  guardian: 'Menphina, the Lover',
  cityState: 'Limsa Lominsa',
  grandCompany: { name: 'Maelstrom', rank: 'Storm Captain' },
  freeCompany: { id: '9232', name: 'Everise' },
  activeJob: { name: 'Machinist', level: 100, icon: 62131, group: 'war-magic' },
  jobs: [
    { name: 'Machinist', level: 100, icon: 62131, group: 'war-magic' },
    { name: 'Culinarian', level: 95, icon: 62115, group: 'hand-land' },
    { name: 'Paladin', level: 90, icon: 62119, group: 'war-magic' },
    { name: 'Blue Mage', level: 80, group: 'limited' },
  ],
};

describe('CharacterComponent', () => {
  async function render() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }],
    });
    const fixture = TestBed.createComponent(CharacterComponent);
    fixture.componentRef.setInput('profileId', 'u-rose');
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    const page = fixture.nativeElement as HTMLElement;
    return { fixture, http, page };
  }

  it('shows the character as the Lodestone does, linking their page there', async () => {
    const { fixture, http, page } = await render();
    expect(page.textContent).toContain('Reading the Lodestone');

    http.expectOne('/api/profiles/u-rose/character').flush({ character: rose });
    await fixture.whenStable();

    expect(page.querySelector('.name')?.textContent).toBe("Ro'se Rya");
    expect(page.querySelector('.title')?.textContent).toBe('The Fresh');
    expect(page.querySelector('.world')?.textContent).toBe('Odin [Light]');
    expect(page.querySelector('.portrait')?.getAttribute('src')).toBe(rose.portrait);
    const facts = Object.fromEntries(
      [...page.querySelectorAll('.facts dt')].map((dt) => [dt.textContent, dt.nextElementSibling?.textContent?.trim()]),
    );
    expect(facts).toMatchObject({
      Job: 'Machinist, level 100',
      'Free company': 'Everise',
      'Grand Company': 'Maelstrom, Storm Captain',
    });
    expect([...page.querySelectorAll('.jobs li')].map((li) => li.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      'Machinist, level 100',
      'Paladin, level 90',
      'Culinarian, level 95',
      'Blue Mage, level 80',
    ]);
    // The game's job icons, where the job has one.
    expect(
      [...page.querySelectorAll('.jobs li')].map((li) => li.querySelector('img')?.getAttribute('src') ?? null),
    ).toEqual(['/api/images/62131', '/api/images/62119', '/api/images/62115', null]);
    // Grouped under headings, in the game's order.
    expect([...page.querySelectorAll('h3')].map((h) => h.textContent)).toEqual([
      'Disciples of War and Magic',
      'Disciples of the Hand and Land',
      'Limited jobs',
    ]);
    expect(page.querySelector('.facts .job-icon')?.getAttribute('src')).toBe('/api/images/62131');
    const link = page.querySelector('a.lodestone') as HTMLAnchorElement;
    expect(link.href).toBe(rose.url);
    expect(link.target).toBe('_blank');
    expect(page.textContent).not.toContain('Reading the Lodestone');
  });

  it('opens the portrait at full size when clicked, and closes it again', async () => {
    const { fixture, http, page } = await render();
    http.expectOne('/api/profiles/u-rose/character').flush({ character: rose });
    await fixture.whenStable();
    expect(page.querySelector('cdt-dialog')).toBeNull();

    (page.querySelector('button.enlarge') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(page.querySelector('cdt-dialog h2')?.textContent).toBe("Ro'se Rya");
    expect(page.querySelector('cdt-dialog .large')?.getAttribute('src')).toBe(rose.portrait);

    (page.querySelector('cdt-dialog .actions button') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(page.querySelector('cdt-dialog')).toBeNull();
  });

  it("says why it can't show the character, in the backend's words", async () => {
    const { fixture, http, page } = await render();

    http
      .expectOne('/api/profiles/u-rose/character')
      .flush(
        { errors: { body: ["The Lodestone has no Ro'se Rya on Odin. Check the name and world in the settings."] } },
        { status: 404, statusText: 'Not Found' },
      );
    await fixture.whenStable();

    expect(page.querySelector('cdt-message[role=alert]')?.textContent).toContain('The Lodestone has no');
    expect(page.querySelector('.name')).toBeNull();
  });
});
