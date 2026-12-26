/** "In Albania", "in Tirana": chosen or typed, only those who are there. */

import { Types } from 'mongoose';
import { chosenPlace, placeInText } from '../domain/basedIn';
import { idsIn, placesOf, type Placed } from '../domain/placeChoices';

interface PlaceAsked {
  country?: unknown;
  city?: unknown;
  /** The search text, where it may name a place. */
  text?: unknown;
}

type InPlace = { _id: { $in: Types.ObjectId[] } };

/** The conditions, and whether the text was a place: then it is not looked for in names and descriptions. */
export async function placeConditions(asked: PlaceAsked, load: () => Promise<Placed[]>): Promise<{ conditions: InPlace[]; textIsPlace: boolean }> {
  const chosen = chosenPlace(asked.country, asked.city);
  const typed = typeof asked.text === 'string' && asked.text.trim() !== '';
  if (!chosen && !typed) return { conditions: [], textIsPlace: false };

  const records = await load();
  const named = typed ? placeInText(asked.text, records.flatMap(placesOf)) : null;
  const conditions = [chosen, named].flatMap((place) =>
    place ? [{ _id: { $in: idsIn(records, place).map((id) => new Types.ObjectId(id)) } }] : [],
  );
  return { conditions, textIsPlace: named !== null };
}
