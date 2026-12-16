import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthStore } from '@everise/auth/data-access';
import { ProfileStore } from '@everise/profile/data-access';
import { AvatarComponent, ButtonComponent, IconComponent, TabComponent, TabsComponent } from '@everise/ui/components';
import { CharacterComponent } from '../character/character.component';

@Component({
  selector: 'cdt-profile',
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
  imports: [
    ButtonComponent,
    TabsComponent,
    TabComponent,
    RouterModule,
    IconComponent,
    AvatarComponent,
    CharacterComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileComponent {
  private readonly profileStore = inject(ProfileStore);
  private readonly authStore = inject(AuthStore);

  $profileLoading = this.profileStore.getProfileLoading;
  $displayName = this.profileStore.displayName;
  $id = this.profileStore.id;
  $image = this.profileStore.image;
  $bio = this.profileStore.bio;
  $following = this.profileStore.following;
  $currentUser = this.authStore.user.id;

  $isUser = computed(() => this.$currentUser() === this.$id());
  // A Waking Sands character's profile: nobody follows them, and only
  // admins change them.
  $isCharacter = computed(() => !!this.profileStore.character());
  // A member who entered their character in the game: shown from the Lodestone.
  $hasGameCharacter = computed(
    () => !this.$isCharacter() && !!this.profileStore.characterName() && !!this.profileStore.server(),
  );

  toggleFollowing() {
    if (this.$following()) {
      this.profileStore.unfollowUser(this.$id);
    } else {
      this.profileStore.followUser(this.$id);
    }
  }
}
