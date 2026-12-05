/**
 * The built (cartoon) avatar: its options, the default, and how they are
 * stored. Small on purpose: every avatar on the site reads it. The builder's
 * choice tables are in `avatarChoices`; drawing is `buildAvatarUrl` (presentation).
 */
import type { Gender } from './accountUser';

export interface AvatarOptions {
  skinColor: string;
  hairColor: string;
  top: string;
  clothing: string;
  clothesColor: string;
  accessories: string;
  facialHair: string;
  facialHairColor: string;
  eyes: string;
  mouth: string;
  eyebrows: string;
}

export function getDefaultAvatarOptions(gender?: Gender): AvatarOptions {
  const isFemale = gender === 'female';
  return {
    skinColor: 'f8d5c0',
    hairColor: '4a312c',
    top: isFemale ? 'longButNotTooLong' : 'shortFlat',
    clothing: 'blazerAndShirt',
    clothesColor: '1a1a2e',
    accessories: '',
    facialHair: '',
    facialHairColor: '2c1b18',
    eyes: 'default',
    mouth: 'smile',
    eyebrows: 'defaultNatural',
  };
}

export function avatarOptionsToSeed(options: AvatarOptions): string {
  return JSON.stringify(options);
}

/** The saved options (stored as JSON), or null when there are none or they don't look like options. */
export function parseAvatarOptions(json: string | undefined): AvatarOptions | null {
  if (!json) return null;
  try {
    const parsed: unknown = JSON.parse(json);
    if (parsed && typeof parsed === 'object' && (parsed as Partial<AvatarOptions>).skinColor) return parsed as AvatarOptions;
    return null;
  } catch {
    return null;
  }
}

/**
 * Options after the profile's gender changes: the default hair for the new
 * gender, no facial hair for women. (The customizer's own adaptation above
 * keeps a hair style the gender still offers.)
 */
export const avatarForNewGender = (options: AvatarOptions, gender: Gender): AvatarOptions => ({
  ...options,
  top: getDefaultAvatarOptions(gender).top,
  facialHair: gender === 'female' ? '' : options.facialHair,
});
