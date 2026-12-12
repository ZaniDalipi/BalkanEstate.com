import { foldText } from '../textFold';

/**
 * Rooms as a flat is described ("Trosoban", "3 sobe", "2+1", "Двустаен",
 * "3 camere") → its bedrooms. The rooms count includes the living room, so
 * a three-room flat has two bedrooms; "2+1" (Albania, Kosovo) is two
 * bedrooms and a living room. A studio or one-room flat counts as one.
 */

/** Room words, folded, → rooms (the half room of "dvoiposoban" counts as no bedroom). */
const ROOM_WORDS: ReadonlyArray<readonly [string, number]> = [
  ['garsonjer', 1], ['garsonijer', 1], ['garsonier', 1], ['studio', 1], ['гарсоњер', 1], ['гарсониер', 1],
  ['jednoiposoban', 1.5], ['jednosoban', 1], ['dvoiposoban', 2.5], ['dvosoban', 2], ['troiposoban', 3.5], ['trosoban', 3],
  ['cetveroiposoban', 4.5], ['cetverosoban', 4], ['cetvoroiposoban', 4.5], ['cetvorosoban', 4], ['petosoban', 5], ['sestosoban', 6],
  ['једнособан', 1], ['двособан', 2], ['трособан', 3], ['четворособан', 4], ['петособан', 5],
  ['еднособен', 1], ['двособен', 2], ['трособен', 3], ['четирисобен', 4],
  ['едностаен', 1], ['двустаен', 2], ['тристаен', 3], ['четиристаен', 4], ['петстаен', 5],
];

const MAX_ROOMS = 20;

/** Bedrooms for a rooms value, or null when it doesn't say. */
export const bedsFromRooms = (value: string): number | null => {
  const text = foldText(value).trim();
  const plusLayout = text.match(/^(\d{1,2})\s*\+\s*\d/);
  if (plusLayout) {
    const beds = Number(plusLayout[1]);
    return beds >= 1 && beds <= MAX_ROOMS ? beds : null;
  }
  const word = ROOM_WORDS.find(([w]) => text.startsWith(foldText(w)));
  const rooms = word ? word[1] : Number((text.match(/^(\d{1,2}(?:[.,]5)?)/)?.[1] ?? '').replace(',', '.'));
  if (!Number.isFinite(rooms) || rooms < 1 || rooms > MAX_ROOMS) return null;
  return Math.max(1, Math.floor(rooms) - 1);
};
