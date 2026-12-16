import { Schemas } from './schemas';

// A member as others see them; `id` identifies them in links and API paths.
export type Profile = Schemas['Profile'];
export type ProfileResponse = Schemas['ProfileResponse'];

// A member's character as their public Lodestone page shows it.
export type LodestoneCharacter = Schemas['LodestoneCharacter'];
export type LodestoneCharacterResponse = Schemas['LodestoneCharacterResponse'];
