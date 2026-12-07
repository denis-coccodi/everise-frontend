import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthStore } from '@everise/auth/data-access';
import {
  BannerComponent,
  CardComponent,
  CommunityLinksComponent,
  IconComponent,
  TagComponent,
} from '@everise/ui/components';
import { ABOUT_INTRO, ABOUT_OPEN, ABOUT_PARTS } from './about-content';

// Who the free company is and what the site offers (/about), a card per part
// of the site. Search engines get the same words (about-content.ts).
@Component({
  selector: 'cdt-about',
  templateUrl: './about.component.html',
  styleUrl: './about.component.scss',
  imports: [RouterLink, BannerComponent, CardComponent, CommunityLinksComponent, IconComponent, TagComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutComponent {
  protected readonly isLoggedIn = inject(AuthStore).loggedIn;
  protected readonly intro = ABOUT_INTRO;
  protected readonly open = ABOUT_OPEN;
  protected readonly parts = ABOUT_PARTS;
}
