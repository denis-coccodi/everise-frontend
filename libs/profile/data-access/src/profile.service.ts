import { LodestoneCharacter, LodestoneCharacterResponse, Profile, ProfileResponse } from '@everise/core/api-types';
import { ApiService } from '@everise/core/http-client';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Service()
export class ProfileService {
  private readonly apiService = inject(ApiService);

  getProfile(id: string): Observable<Profile> {
    return this.apiService
      .get<ProfileResponse>('/profiles/' + encodeURIComponent(id))
      .pipe(map((data) => data.profile));
  }

  // The member's character as the Lodestone shows it (members only).
  character(id: string): Observable<LodestoneCharacter> {
    return this.apiService
      .get<LodestoneCharacterResponse>(`/profiles/${encodeURIComponent(id)}/character`)
      .pipe(map((data) => data.character));
  }
}
