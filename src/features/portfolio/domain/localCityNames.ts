/** Cities whose English name, the one listings are filed under, is not how people there write it. */

import { foldText } from '@/src/shared/search';

const NAMES = [
  ['Belgrade', 'Beograd'],
  ['Bucharest', 'București'],
  ['Athens', 'Αθήνα'],
  ['Thessaloniki', 'Solun', 'Selanik', 'Salonic'],
  ['Skopje', 'Shkup', 'Skoplje'],
  ['Pristina', 'Prishtina', 'Priština'],
  ['Corfu', 'Κέρκυρα'],
  ['Durrës', 'Drač', 'Драч'],
  ['Ohrid', 'Ohër'],
];
const GROUPS = NAMES.map((names) => names.map(foldText));

/** Every way to write this city, as search words. */
export const cityNames = (city: string): string[] => {
  const own = foldText(city);
  return own ? (GROUPS.find((group) => group.includes(own)) ?? [own]) : [];
};
