import type { TowerRule } from './played-deaths.model';

// The mechanics, by fight (wtfdig's key), where each player takes their own
// tower of a set (played-deaths-towers.ts): which attack is a tower's (cast
// where the tower is, its soak hitting whoever stands in it), and how many
// towers a set has. Which tower is whose comes from the strategy's words.
export const TOWER_RULES: Record<string, TowerRule> = {
  // Enuo (Extreme), the intermission: two sets of four towers, two on each
  // side, at random among four places per side (the user, 2026-12-02); one
  // set for the tanks and healers, one for the DPS, in either order (the
  // user's logs). Hector: "Take Northmost/Southmost tower on West/East side".
  ex8: { mechanic: 'Intermission / Towers', tower: 'Empty Shadow', perSet: 4 },
};
