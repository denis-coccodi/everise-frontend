import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { errorMessageOf } from '@everise/core/data-access';
import { API_URL, gameImageUrl } from '@everise/core/http-client';
import { ProfileService } from '@everise/profile/data-access';
import { CardComponent, MessageComponent } from '@everise/ui/components';

// The groups a character's levels are listed in, with their headings.
const JOB_GROUPS = [
  { id: 'war-magic', title: 'Disciples of War and Magic' },
  { id: 'hand-land', title: 'Disciples of the Hand and Land' },
  { id: 'limited', title: 'Limited jobs' },
] as const;

// A member's character as their public Lodestone page shows it: portrait, who they are in the game, their free company
// and every job's level. The backend reads the Lodestone at most once a day per character.
@Component({
  selector: 'cdt-profile-character',
  templateUrl: './character.component.html',
  styleUrl: './character.component.scss',
  imports: [CardComponent, MessageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CharacterComponent {
  // The member whose character it is.
  readonly profileId = input.required<string>();

  private readonly service = inject(ProfileService);
  private readonly apiUrl = inject(API_URL);
  protected readonly load = rxResource({
    params: () => this.profileId(),
    stream: ({ params }) => this.service.character(params),
  });
  protected readonly character = computed(() => (this.load.hasValue() ? this.load.value() : null));
  // The levels by group, in the game's order, each with its heading; empty groups left out.
  protected readonly jobGroups = computed(() => {
    const jobs = this.character()?.jobs ?? [];
    return JOB_GROUPS.map((group) => ({ ...group, jobs: jobs.filter((job) => job.group === group.id) })).filter(
      (group) => group.jobs.length,
    );
  });
  // Why it couldn't be shown, in the backend's words (no such character, the Lodestone down…).
  protected readonly error = computed(() => errorMessageOf(this.load));

  // A class or job's framed icon, from the game data; none for a name it doesn't know yet.
  protected icon(id: number | undefined) {
    return gameImageUrl(this.apiUrl, id);
  }
}
