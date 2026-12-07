import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HOME_ABOUT } from './home-about-text';

// Who the free company is and what the site offers, for guests under the
// home page's feeds. Search engines get the same words (home-about-text.ts).
@Component({
  selector: 'cdt-home-about',
  templateUrl: './home-about.component.html',
  styleUrl: './home-about.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeAboutComponent {
  protected readonly paragraphs = HOME_ABOUT;
}
