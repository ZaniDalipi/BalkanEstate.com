/** The avatar builder's choices (the tables it offers) and the rules that pick from them. */
import type { Gender } from './accountUser';
import { getDefaultAvatarOptions, type AvatarOptions } from './avatarOptions';

/** One choice: the value DiceBear's Avataaars style takes, and its label's translation key. */
export interface AvatarChoice {
  value: string;
  labelKey: string;
}

export const SKIN_COLORS: AvatarChoice[] = [
  { value: 'f8d5c0', labelKey: 'account:avatar.skinColors.light' },
  { value: 'edb98a', labelKey: 'account:avatar.skinColors.lightTan' },
  { value: 'd08b5b', labelKey: 'account:avatar.skinColors.tan' },
  { value: 'ae5d29', labelKey: 'account:avatar.skinColors.brown' },
  { value: '614335', labelKey: 'account:avatar.skinColors.dark' },
  { value: 'ffdbb4', labelKey: 'account:avatar.skinColors.peach' },
];

export const HAIR_COLORS: AvatarChoice[] = [
  { value: '2c1b18', labelKey: 'account:avatar.hairColors.black' },
  { value: '4a312c', labelKey: 'account:avatar.hairColors.darkBrown' },
  { value: '724133', labelKey: 'account:avatar.hairColors.brown' },
  { value: 'a55728', labelKey: 'account:avatar.hairColors.auburn' },
  { value: 'b58143', labelKey: 'account:avatar.hairColors.honey' },
  { value: 'd6b370', labelKey: 'account:avatar.hairColors.blonde' },
  { value: 'e8e1e1', labelKey: 'account:avatar.hairColors.gray' },
  { value: 'c93305', labelKey: 'account:avatar.hairColors.red' },
];

export const HAIR_STYLES_MALE: AvatarChoice[] = [
  { value: 'shortFlat', labelKey: 'account:avatar.hairStyles.shortFlat' },
  { value: 'shortRound', labelKey: 'account:avatar.hairStyles.shortRound' },
  { value: 'shortWaved', labelKey: 'account:avatar.hairStyles.shortWavy' },
  { value: 'shortCurly', labelKey: 'account:avatar.hairStyles.shortCurly' },
  { value: 'theCaesar', labelKey: 'account:avatar.hairStyles.caesar' },
  { value: 'theCaesarAndSidePart', labelKey: 'account:avatar.hairStyles.caesarSidePart' },
  { value: 'sides', labelKey: 'account:avatar.hairStyles.sides' },
  { value: 'dreads01', labelKey: 'account:avatar.hairStyles.dreads' },
  { value: 'frizzle', labelKey: 'account:avatar.hairStyles.frizzle' },
];

export const HAIR_STYLES_FEMALE: AvatarChoice[] = [
  { value: 'longButNotTooLong', labelKey: 'account:avatar.hairStyles.long' },
  { value: 'straight01', labelKey: 'account:avatar.hairStyles.straight' },
  { value: 'straight02', labelKey: 'account:avatar.hairStyles.straight2' },
  { value: 'bob', labelKey: 'account:avatar.hairStyles.bob' },
  { value: 'bun', labelKey: 'account:avatar.hairStyles.bun' },
  { value: 'curly', labelKey: 'account:avatar.hairStyles.curly' },
  { value: 'curvy', labelKey: 'account:avatar.hairStyles.curvy' },
  { value: 'bigHair', labelKey: 'account:avatar.hairStyles.bigHair' },
  { value: 'miaWallace', labelKey: 'account:avatar.hairStyles.sleek' },
  { value: 'straightAndStrand', labelKey: 'account:avatar.hairStyles.withStrand' },
  { value: 'fro', labelKey: 'account:avatar.hairStyles.afro' },
];

export const CLOTHING: AvatarChoice[] = [
  { value: 'blazerAndShirt', labelKey: 'account:avatar.clothing.suitAndShirt' },
  { value: 'blazerAndSweater', labelKey: 'account:avatar.clothing.blazerAndSweater' },
  { value: 'collarAndSweater', labelKey: 'account:avatar.clothing.collarAndSweater' },
  { value: 'shirtCrewNeck', labelKey: 'account:avatar.clothing.crewNeck' },
  { value: 'shirtVNeck', labelKey: 'account:avatar.clothing.vNeck' },
  { value: 'shirtScoopNeck', labelKey: 'account:avatar.clothing.scoopNeck' },
];

export const CLOTHES_COLORS: AvatarChoice[] = [
  { value: '1a1a2e', labelKey: 'account:avatar.clothesColors.black' },
  { value: '2d2d2d', labelKey: 'account:avatar.clothesColors.charcoal' },
  { value: '262e33', labelKey: 'account:avatar.clothesColors.dark' },
  { value: '3c4f5c', labelKey: 'account:avatar.clothesColors.navy' },
  { value: '25557c', labelKey: 'account:avatar.clothesColors.blue' },
  { value: '4a3728', labelKey: 'account:avatar.clothesColors.brown' },
  { value: '2e3d30', labelKey: 'account:avatar.clothesColors.forest' },
  { value: '5c2a3a', labelKey: 'account:avatar.clothesColors.burgundy' },
  { value: '929598', labelKey: 'account:avatar.clothesColors.gray' },
  { value: 'e6e6e6', labelKey: 'account:avatar.clothesColors.lightGray' },
  { value: '65c9ff', labelKey: 'account:avatar.clothesColors.lightBlue' },
  { value: '5199e4', labelKey: 'account:avatar.clothesColors.brightBlue' },
];

export const ACCESSORIES: AvatarChoice[] = [
  { value: '', labelKey: 'account:avatar.accessories.none' },
  { value: 'prescription01', labelKey: 'account:avatar.accessories.glasses1' },
  { value: 'prescription02', labelKey: 'account:avatar.accessories.glasses2' },
  { value: 'round', labelKey: 'account:avatar.accessories.roundGlasses' },
  { value: 'wayfarers', labelKey: 'account:avatar.accessories.wayfarers' },
  { value: 'sunglasses', labelKey: 'account:avatar.accessories.sunglasses' },
];

export const FACIAL_HAIR: AvatarChoice[] = [
  { value: '', labelKey: 'account:avatar.facialHair.none' },
  { value: 'beardLight', labelKey: 'account:avatar.facialHair.lightBeard' },
  { value: 'beardMedium', labelKey: 'account:avatar.facialHair.mediumBeard' },
  { value: 'beardMajestic', labelKey: 'account:avatar.facialHair.fullBeard' },
  { value: 'moustacheFancy', labelKey: 'account:avatar.facialHair.fancyMustache' },
  { value: 'moustacheMagnum', labelKey: 'account:avatar.facialHair.magnumMustache' },
];

export const FACIAL_HAIR_COLORS: AvatarChoice[] = [
  { value: '2c1b18', labelKey: 'account:avatar.facialHairColors.black' },
  { value: '4a312c', labelKey: 'account:avatar.facialHairColors.darkBrown' },
  { value: '724133', labelKey: 'account:avatar.facialHairColors.brown' },
  { value: 'a55728', labelKey: 'account:avatar.facialHairColors.auburn' },
  { value: 'b58143', labelKey: 'account:avatar.facialHairColors.honey' },
  { value: 'd6b370', labelKey: 'account:avatar.facialHairColors.blonde' },
  { value: 'e8e1e1', labelKey: 'account:avatar.facialHairColors.gray' },
  { value: 'c93305', labelKey: 'account:avatar.facialHairColors.red' },
];

export const EYES: AvatarChoice[] = [
  { value: 'default', labelKey: 'account:avatar.eyes.default' },
  { value: 'happy', labelKey: 'account:avatar.eyes.happy' },
  { value: 'wink', labelKey: 'account:avatar.eyes.wink' },
  { value: 'squint', labelKey: 'account:avatar.eyes.squint' },
  { value: 'side', labelKey: 'account:avatar.eyes.side' },
  { value: 'surprised', labelKey: 'account:avatar.eyes.surprised' },
];

export const MOUTHS: AvatarChoice[] = [
  { value: 'smile', labelKey: 'account:avatar.mouths.smile' },
  { value: 'twinkle', labelKey: 'account:avatar.mouths.twinkle' },
  { value: 'default', labelKey: 'account:avatar.mouths.default' },
  { value: 'serious', labelKey: 'account:avatar.mouths.serious' },
  { value: 'grimace', labelKey: 'account:avatar.mouths.grimace' },
  { value: 'eating', labelKey: 'account:avatar.mouths.smirk' },
];

export const EYEBROWS: AvatarChoice[] = [
  { value: 'defaultNatural', labelKey: 'account:avatar.eyebrows.default' },
  { value: 'flatNatural', labelKey: 'account:avatar.eyebrows.flat' },
  { value: 'raisedExcitedNatural', labelKey: 'account:avatar.eyebrows.excited' },
  { value: 'upDownNatural', labelKey: 'account:avatar.eyebrows.quirky' },
  { value: 'frownNatural', labelKey: 'account:avatar.eyebrows.frown' },
  { value: 'angryNatural', labelKey: 'account:avatar.eyebrows.intense' },
];

/** The hair styles offered: the long styles for women, the short ones otherwise. */
export const hairStylesFor = (gender?: Gender): AvatarChoice[] => (gender === 'female' ? HAIR_STYLES_FEMALE : HAIR_STYLES_MALE);

/** Options carried over to another gender: a hair style it doesn't offer becomes its default; women have no facial hair. */
export const adaptAvatarToGender = (options: AvatarOptions, gender?: Gender): AvatarOptions => {
  const offered = hairStylesFor(gender).some(h => h.value === options.top);
  return {
    ...options,
    top: offered ? options.top : getDefaultAvatarOptions(gender).top,
    facialHair: gender === 'female' ? '' : options.facialHair,
  };
};

/** A random avatar; `random` returns [0, 1) like Math.random. */
export const randomAvatarOptions = (gender: Gender | undefined, random: () => number): AvatarOptions => {
  const pick = (arr: AvatarChoice[]): string => arr[Math.floor(random() * arr.length)].value;
  const isFemale = gender === 'female';
  return {
    skinColor: pick(SKIN_COLORS),
    hairColor: pick(HAIR_COLORS),
    top: pick(hairStylesFor(gender)),
    clothing: pick(CLOTHING),
    clothesColor: pick(CLOTHES_COLORS),
    accessories: random() > 0.5 ? pick(ACCESSORIES.filter(a => a.value)) : '',
    facialHair: !isFemale && random() > 0.6 ? pick(FACIAL_HAIR.filter(f => f.value)) : '',
    facialHairColor: pick(FACIAL_HAIR_COLORS),
    eyes: pick(EYES),
    mouth: pick(MOUTHS),
    eyebrows: pick(EYEBROWS),
  };
};
