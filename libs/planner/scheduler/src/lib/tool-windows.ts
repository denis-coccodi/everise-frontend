import type { PullTimeline } from '@everise/core/api-types';
import { withAetherflow } from './aetherflow';
import { withHolds } from './death-repair';
import type { Hold } from './death-repair.model';
import { withBans } from './edits';
import type { PlanEdits } from './edits.model';
import { withEnablerWindows } from './enabled-windows';
import { withFairyAway } from './fairy-heals';
import { withDraws } from './opening';
import { withSoloPhases } from './solo-phases';
import { withTargetsGone } from './untargetable';
import type { Opening } from './openers.model';
import type { HealTool, Mechanic, MitigationTool } from './plan.model';

// The tools as the pull and the opener allow them: a scholar's fairy
// orders wait for her while Dissipation has her away; Aetherflow comes
// with its refills and the Faerie Gauge as it's spent, an astrologian's
// cards with their draws; Reprisal, Feint and Addle wait out the time nothing can be
// targeted (`withTargetsGone`); Lux Solaris and Star Prism
// wait for the burst that grants them, past a wipe point (`late`) as their rotation has it, and Improvised Finish
// stays out of the burst windows; the user's removed skills aren't
// planned where they were, nor cooldowns held for a death in their window.
// In a solo phase each player's reach only themselves (`withSoloPhases`).
export function toolWindows(
  timeline: PullTimeline,
  opening: Opening,
  edits: PlanEdits | undefined,
  mechanics: Mechanic[],
  holds?: Hold[],
  late?: Map<number, number>,
) {
  const { dissipations, refills } = opening;
  return <T extends MitigationTool | HealTool>(tools: T[]) =>
    withHolds(
      withBans(
        withEnablerWindows(
          timeline,
          withDraws(
            withAetherflow(
              timeline,
              withFairyAway(timeline, withSoloPhases(timeline, withTargetsGone(timeline, tools)), dissipations),
              refills,
            ),
            opening,
          ),
          late,
        ),
        edits,
        mechanics,
      ),
      holds,
    );
}
