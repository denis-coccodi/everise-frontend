// A part of the site, as the About page shows it (about-content.ts).
export interface AboutPart {
  title: string;
  path: string;
  // The home page's tab it opens (/?view=...), for the home page's parts.
  view?: 'hunts' | 'global';
  // Icon names of the ui library's cdt-icon (IconName), spelled out here so
  // the Worker can read this file without the app's libraries.
  icon: 'shield' | 'party' | 'refresh' | 'bell' | 'compose' | 'calendar' | 'venue' | 'shuffle' | 'chart' | 'chat';
  text: string;
  membersOnly?: boolean;
  // Shown only where that feature is switched on (the environment files'
  // `features`, route data in app.routes.ts), as a card across the grid, first.
  feature?: 'planner';
}
