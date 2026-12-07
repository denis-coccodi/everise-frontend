import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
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
  private readonly authStore = inject(AuthStore);
  protected readonly isLoggedIn = this.authStore.loggedIn;
  // Whether the session check has answered: until then a member counts as
  // signed out, and the sign-up link would flash.
  protected readonly userChecked = this.authStore.getUserLoaded;
  protected readonly intro = ABOUT_INTRO;
  protected readonly open = ABOUT_OPEN;
  // Whether the fight planner is switched on: route data (app.routes.ts).
  readonly planner = input(false);
  protected readonly parts = computed(() => ABOUT_PARTS.filter((part) => !part.feature || this.planner()));
}
