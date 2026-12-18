import { IsActiveMatchOptions } from '@angular/router';
import { environment } from '../../../environments/environment';
import type { Features, NavGroup } from './nav-group.model';

// The site's pages after Home, by what they are for: being with other
// players, and tools for playing. A new page joins a group, so the bar keeps
// its width. Pages of features switched off are left out.
export function navGroups(features: Features): NavGroup[] {
  return [
    {
      label: 'Community',
      pages: [
        // The Party Finder opens on Everise's home, Light with all its worlds
        // (party-finder/data-access's party-finder-query.ts).
        { label: 'Party Finder', icon: 'party', path: '/party-finder', query: { dc: 'light' } },
        { label: 'Venues', icon: 'venue', path: '/venues' },
        { label: 'Events', icon: 'calendar', path: '/events' },
        { label: 'The Waking Sands', icon: 'chat', path: '/waking-sands' },
      ],
    },
    {
      label: 'Tools',
      pages: [
        // The roulette opens with the everyday content ticked: Dungeons,
        // Trials — Normal and Raids — Normal, by the backend's duty group ids
        // (roulette/data-access's settings-query.ts). Kept here rather than
        // imported, so the roulette's code stays out of the main bundle.
        { label: 'Duty Roulette', icon: 'shuffle', path: '/roulette', query: { types: '1,3,6' } },
        { label: 'Market History', icon: 'chart', path: '/market-history' },
        ...(features['market-alerts']
          ? [{ label: 'Market Alerts', icon: 'bell' as const, path: '/market-alerts' }]
          : []),
        { label: 'Fight Planner', icon: 'shield', path: '/planner' },
      ],
    },
  ];
}

export const NAV_GROUPS = navGroups(environment.features);

// A page's link is current on the page and below it (a listing's own page),
// whatever its query string picks.
export const PAGE_MATCH: IsActiveMatchOptions = {
  paths: 'subset',
  queryParams: 'ignored',
  matrixParams: 'ignored',
  fragment: 'ignored',
};
