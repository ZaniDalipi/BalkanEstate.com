/**
 * Search inside one agency's or agent's listings, over everything a listing
 * says about itself. Every word has to hold. It looks for what was typed
 * first; only when no listing has that does it accept other word endings, then
 * the descriptions, then typing mistakes — so a clear search is never diluted
 * and an unclear one still finds something. Pure.
 */

import type { Property } from '@/types';
import { matchTerm, parseSearchQuery, type QueryIntent } from '@/src/shared/search';
import type { ListingFacts } from './listingFacts';
import { saysSomething, stem, type PortfolioQuery, type Requirement } from './portfolioQuery';

export interface SearchableListing {
  property: Property;
  facts: ListingFacts;
}

type Leniency = 'typed' | 'endings' | 'description' | 'mistakes';
const LENIENCIES: Leniency[] = ['typed', 'endings', 'description', 'mistakes'];

/** Below this a number on a home for sale means thousands: "under 300". */
const THOUSANDS_BELOW = 1_000;
/** When no home has the size asked for, this much more or less will do. */
const SIZE_SLACK = 0.1;

/** At the start of a word; a short number has to be the whole of it. */
const has = (text: string, word: string): boolean => text.includes(/^\d{1,2}$/.test(word) ? ` ${word} ` : ` ${word}`);

/** What a word means in the search's own vocabulary: "flat" is an apartment, "garage" is parking. */
function meaning(word: string): (property: Property) => boolean {
  const { intent } = parseSearchQuery(word);
  const checks: ((p: Property) => boolean)[] = [];
  const when = (key: keyof QueryIntent, check: (p: Property) => boolean) => intent[key] !== undefined && checks.push(check);
  const { propertyType, listingType, beds } = intent;
  when('propertyType', (p) => p.propertyType === propertyType || (propertyType === 'villa' && p.propertyType === 'luxury-villa'));
  when('listingType', (p) => (p.listingType || 'sale') === listingType);
  when('beds', (p) => (p.beds ?? 0) <= (beds ?? 0));
  when('hasPool', (p) => Boolean(p.hasPool));
  when('hasGarden', (p) => Boolean(p.hasGarden));
  when('hasParking', (p) => Boolean(p.parking) || p.propertyType === 'parking');
  when('hasBalcony', (p) => Boolean(p.hasBalcony || p.balconies));
  when('hasTerrace', (p) => Boolean(p.terraces));
  when('hasBasement', (p) => Boolean(p.basementRooms));
  when('furnished', (p) => p.furnishing === 'furnished');
  when('seaView', (p) => p.viewType === 'sea');
  return checks.length > 0 ? (p) => checks.every((check) => check(p)) : () => false;
}

type Check = (listing: SearchableListing, leniency: Leniency) => boolean;

function checkFor(requirement: Requirement): Check {
  if (requirement.kind === 'word') {
    const { word } = requirement;
    const means = meaning(word);
    const isNumber = /^\d+$/.test(word);
    return ({ property, facts }, leniency) => {
      if (has(facts.words, word) || means(property)) return true;
      if (leniency === 'typed') return false;
      if (has(facts.words, stem(word))) return true;
      if (leniency === 'endings') return false;
      if (has(facts.story, stem(word))) return true;
      return leniency === 'mistakes' && !isNumber && (matchTerm(word, facts.words.trim()) !== null || matchTerm(word, facts.story.trim()) !== null);
    };
  }
  const { min, max } = requirement;
  const within = (value: number, slack = 0) => value >= min * (1 - slack) && value <= max * (1 + slack);

  if (requirement.kind === 'count') {
    const { word } = requirement;
    const exact = new RegExp(`(?<= )(\\d+) ${word} |(?<= )${word} (\\d+) `, 'g');
    const loose = new RegExp(`(?<= )(\\d+) ${stem(word)}|(?<= )${stem(word)}\\w* (\\d+) `, 'g');
    const any = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].some(([, before, after]) => within(Number(before ?? after)));
    return ({ facts }, leniency) =>
      any(facts.words, exact) || (leniency !== 'typed' && any(facts.words, loose)) || (leniency === 'mistakes' && any(facts.story, loose));
  }
  if (requirement.kind === 'area') {
    return ({ facts }, leniency) =>
      facts.areas.some((area) => within(area)) || (leniency === 'mistakes' && min === max && facts.areas.some((area) => within(area, SIZE_SLACK)));
  }
  return ({ property }) => {
    const money = (limit: number) => (property.listingType !== 'rent' && limit < THOUSANDS_BELOW ? limit * 1_000 : limit);
    return property.price > 0 && property.price >= money(min) && property.price <= money(max);
  };
}

/** The listings that satisfy the query, in the order they came. */
export function searchPortfolio(listings: readonly SearchableListing[], query: PortfolioQuery): SearchableListing[] {
  if (!saysSomething(query)) return [...listings];
  const { whole, phrases, exclusions } = query;
  const checks = query.requirements.map(checkFor);

  const allowed = listings.filter(({ facts }) => {
    const text = facts.words + facts.story;
    return phrases.every((phrase) => text.includes(` ${phrase}`)) && exclusions.every((word) => !has(facts.words, word));
  });
  // Typed as it stands somewhere, a reference like "104-22" included.
  const literally = (facts: ListingFacts) => whole.length >= 3 && has(facts.words, whole);

  for (const leniency of LENIENCIES) {
    const found = allowed.filter((listing) => literally(listing.facts) || checks.every((check) => check(listing, leniency)));
    if (found.length > 0) return found;
  }
  return [];
}
