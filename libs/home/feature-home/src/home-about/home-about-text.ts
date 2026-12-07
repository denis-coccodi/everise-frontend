// The home page's "About Everise" words, shown to guests under the feeds
// (HomeAboutComponent) and sent to search engines with the page
// (worker/seo/static-pages.ts), so both say the same. The first paragraph is
// the free company's own description; the rest says what the guide
// (docs/_guide) says, so keep them in step with it.
export const HOME_ABOUT: readonly string[] = [
  'Everise is a social free company: mostly we chat in the free company chat, and sometimes team up for ' +
    'simple things like roulettes, or for Extreme trials. The site is open to everyone, in the free company or not.',
  'Without an account you can read the Weekly and Hunts tabs and the Global Feed, browse the Party Finder, ' +
    'Events and Venues, and spin the Duty Roulette. With one you can also post, follow other members, see ' +
    'market prices, and chat with the Scions in the Waking Sands.',
  'The Party Finder shows every party being recruited in the game right now, on any data centre, without ' +
    'logging in to the game. Pick your region and your world to see what you can join, and share a listing ' +
    'with the free company.',
  'The Weekly tab counts down to the next daily, Grand Company and weekly resets in your own time zone, with ' +
    "this week's Fashion Report. Events lists the club nights, parties, races and gatherings players run in the " +
    "game this week, from Partake, the community's event calendar, and Venues the player-run taverns and clubs " +
    'that host them.',
  "For members, Market History shows an item's price over time on every world of your region, and where it " +
    "sells cheapest right now, so you can see where to buy before you travel. Can't decide what to run? The Duty Roulette's " +
    "three reels pick a duty type, a duty, and a way to run it, from the game's real duty list.",
];
