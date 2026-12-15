import { createAvatar } from '@dicebear/core';
import { avataaars } from '@dicebear/collection';
import type { AvatarOptions } from '../../domain/avatarOptions';

type Style = Parameters<typeof avataaars.create>[0]['options'];
// The option values are checked against the choice tables, not DiceBear's own unions.
type Part<K extends keyof Style> = NonNullable<Style[K]>;

/** The avatar drawn by DiceBear's Avataaars style, as a data: URL. */
export function buildAvatarUrl(options: AvatarOptions): string {
  const avatar = createAvatar(avataaars, {
    skinColor: [options.skinColor],
    hairColor: [options.hairColor],
    top: [options.top] as Part<'top'>,
    clothing: [options.clothing] as Part<'clothing'>,
    clothesColor: [options.clothesColor],
    accessories: (options.accessories ? [options.accessories] : []) as Part<'accessories'>,
    accessoriesProbability: options.accessories ? 100 : 0,
    facialHair: (options.facialHair ? [options.facialHair] : []) as Part<'facialHair'>,
    facialHairProbability: options.facialHair ? 100 : 0,
    facialHairColor: options.facialHairColor ? [options.facialHairColor] : [],
    eyes: [options.eyes] as Part<'eyes'>,
    mouth: [options.mouth] as Part<'mouth'>,
    eyebrows: [options.eyebrows] as Part<'eyebrows'>,
    backgroundColor: ['b6e3f4'],
  });
  return avatar.toDataUri();
}
