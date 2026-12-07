// The About page's words (/about), shown by AboutComponent and sent to
// search engines with the page (worker/seo/static-pages.ts), so both say the
// same. The intro is the free company's own description; the parts say what
// the guide (docs/_guide) says, so keep them in step with it.

import type { AboutPart } from './about.model';

export const ABOUT_INTRO =
  'Everise is a social free company on Odin (Light, EU): mostly we chat in the free company chat, and sometimes ' +
  'team up for simple things like roulettes, or for Extreme trials.';

export const ABOUT_OPEN =
  'The site is open to everyone, in the free company or not. Most of it works without an account; ' +
  'an account adds posting, following other members, Market History and the Waking Sands.';

export const ABOUT_PARTS: readonly AboutPart[] = [
  {
    title: 'Fight planner',
    path: '/planner',
    icon: 'shield',
    text:
      "Plan your party's heals and mitigations for Extreme, Savage and Ultimate fights from an FFLogs report. " +
      'For every death in a pull it shows what killed them, where everyone stood, and whose mistake it was, ' +
      'by the strategy your static plays.',
    feature: 'planner',
  },
  {
    title: 'Party Finder',
    path: '/party-finder',
    icon: 'party',
    text:
      'Every party being recruited in the game right now, on any data centre, without logging in to the game. ' +
      'Pick your region and world, and share a listing with the free company.',
  },
  {
    title: 'Weekly',
    path: '/',
    icon: 'refresh',
    text:
      "Countdowns to the daily, Grand Company and weekly resets in your own time zone, with this week's " +
      'Fashion Report.',
  },
  {
    title: 'Hunts',
    path: '/',
    view: 'hunts',
    icon: 'bell',
    text: 'The hunt trains the hunt groups announce, a window per data centre: about to start, running now, and the last one.',
  },
  {
    title: 'Global Feed',
    path: '/',
    view: 'global',
    icon: 'compose',
    text: "Everyone's posts, live as they're posted, by topic: clears, shared Party Finder listings and roulette results.",
  },
  {
    title: 'Events',
    path: '/events',
    icon: 'calendar',
    text:
      'Club nights, parties, races and gatherings players run in the game this week, from Partake, ' +
      "the community's event calendar.",
  },
  {
    title: 'Venues',
    path: '/venues',
    icon: 'venue',
    text: 'The player-run taverns and clubs that host those nights, and when they open.',
  },
  {
    title: 'Duty Roulette',
    path: '/roulette',
    icon: 'shuffle',
    text:
      "Can't decide what to run? Three reels pick a duty type, a duty and a way to run it, from the game's " +
      'real duty list.',
  },
  {
    title: 'Market History',
    path: '/market-history',
    icon: 'chart',
    text:
      "An item's price over time on every world of your region, and where it sells cheapest right now, " +
      'so you know where to buy before you travel.',
    membersOnly: true,
  },
  {
    title: 'The Waking Sands',
    path: '/waking-sands',
    icon: 'chat',
    text: "Talk with Tataru, Y'shtola and the other Scions in their rooms in Vesper Bay, alongside the members.",
    membersOnly: true,
  },
];
