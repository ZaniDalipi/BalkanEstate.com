import { matchWord } from './valueWords/matchWord';
import {
  CONDITION_WORDS,
  FURNISHING_WORDS,
  HEATING_WORDS,
  ORIENTATION_WORDS,
  VIEW_WORDS,
} from './valueWords/featureWords';

/**
 * Parsers that turn a free-text attribute value ("1.2 km", "Fully furnished",
 * "Centralno grijanje") into the enum / number our Property model stores.
 */

/** Parse a distance string like "500m", "1.2 km", "800 metara" → number in metres. */
export const parseDistanceValue = (v: string): number | null => {
  const m = v.match(/(\d[\d.,\s]*\d|\d)\s*(km|км|χλμ|километ|m\b|mi\b|kilomet|meter|metar|metre|metri|metra|метр|μ\.?(?=\s|$))/i);
  if (!m) {
    const plain = v.match(/(\d[\d.,\s]*\d|\d)/);
    if (plain) {
      const n = parseFloat(plain[1].replace(/[\s.]/g, '').replace(',', '.'));
      if (n >= 1 && n <= 100_000) return n;
    }
    return null;
  }
  const rawNum = parseFloat(m[1].replace(/[\s]/g, '').replace(',', '.'));
  const unit = m[2].toLowerCase();
  const metres = /km|kilomet|км|километ|χλμ/i.test(unit) ? rawNum * 1000 : rawNum;
  if (metres >= 1 && metres <= 200_000) return metres;
  return null;
};

/** Furnished / semi-furnished / unfurnished, from the value in any language ("Namješteno", "I mobiluar", "Επιπλωμένο"). */
export const mapFurnishingValue = (v: string): string | undefined => matchWord(v, FURNISHING_WORDS);

/** Heating, from the value in any language ("Centralno grijanje", "Ngrohje me gaz", "Κεντρική θέρμανση"). */
export const mapHeatingValue = (v: string): string | undefined => matchWord(v, HEATING_WORDS);

/** Condition, from the value in any language ("Novogradnja", "Za renoviranje", "Shkëlqyeshme"). */
export const mapConditionValue = (v: string): string | undefined => matchWord(v, CONDITION_WORDS);

/** View, from the value in any language ("Pogled na more", "Pamje nga deti", "Θέα θάλασσα"). */
export const mapViewValue = (v: string): string | undefined => matchWord(v, VIEW_WORDS);

/** Compass direction, from the value in any language ("Jugozapad", "Verilindje", "Νότιος"). */
export const mapOrientationValue = (v: string): string | undefined => matchWord(v, ORIENTATION_WORDS);
