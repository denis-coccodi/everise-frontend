# planner-feature-planner

The Fight Planner page (`/planner`). Guests plan too, within the FFLogs lookups the backend gives them (10 new reports and 10 new pulls an hour, shown in a note); everyone gets the tool (`cdt-planner-tool`, which provides `PlannerStore` and `PlanStore`):

- `cdt-planner-report-form`: the FFLogs report link or code (a pull's link opens that pull).
- `cdt-planner-pull-list`: the report's Extreme, Savage and Ultimate pulls, a group per fight, to pick one; the one open is shown pressed.
- `cdt-planner-pull-view`: the pull picked, a tab per player, as played and as planned on one timeline (side by side on laptops and up; on narrower screens one at a time, from the view tabs):
  - `cdt-planner-pull-compare`: the timeline, a table with a row per moment (`compareLog`): what happened then as played (`cdt-planner-played-entry`: a hit they took and what covered it, a heal or mitigation they used, their death) beside what the plan has then (`cdt-planner-plan-entry`: what to use, and each hit with the plan's mitigations and shields up, what the shields absorb, the HP it lands on and what it leaves, against how it went);
  - `cdt-planner-plan-view`: the HP margin, planning the party's mitigations, shields and heals (`PlanStore`, which runs the scheduler in the browser), and how the plan went for the party and for the player.
  - `cdt-planner-deaths`: the pull's deaths as played, before any replanning (`playedDeaths`): when, to what, why, and who is to blame, with a count of who was blamed most. It folds away, as the timeline and the HP chart do. It shows only for fights wtfdig covers, with a strategy dropdown, and each death's mechanic picture (from the backend's `/planner/pictures`) and the strategy's words for the player's spot; the strategy's partners for each mechanic (`strategyPartners`) go to `playedDeaths`. `cdt-planner-death-snapshot` (where everyone stood at a death, from `snapshotAt`) isn't shown for now: positions from hits within 5 s were too far off to judge by. Above the list, `cdt-planner-spots` gives each player's spot (from `autoSpots`) in a dropdown to change; changes are kept per report in the browser (`spots-state.ts`).

Both kinds of entry share `log-entries.scss`; the sections that fold away share `fold.scss` and `fold-state.ts`.
