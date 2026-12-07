import { TestBed } from '@angular/core/testing';
import { HomeAboutComponent } from './home-about.component';
import { HOME_ABOUT } from './home-about-text';

describe('HomeAboutComponent', () => {
  it('says who the free company is and what the site offers, under a heading', () => {
    const fixture = TestBed.createComponent(HomeAboutComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('h2')?.textContent).toBe('About Everise');
    expect(element.querySelectorAll('p').length).toBe(HOME_ABOUT.length);
    expect(element.textContent).toContain('social free company');
  });
});
