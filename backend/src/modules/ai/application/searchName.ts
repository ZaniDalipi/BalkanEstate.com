import { nameableFilters, readName } from '../domain/searchName';
import { NAME_FROM_FILTERS, NAME_FROM_PLACE } from '../domain/searchNamePrompt';
import { askForText, WAITING_TIMEOUT_MS } from '../infrastructure/claudeClient';

const ask = async (account: string, instructions: string, input: object): Promise<string> =>
  readName(await askForText({ feature: 'search name', account, instructions, content: JSON.stringify(input), timeoutMs: WAITING_TIMEOUT_MS }));

/** A name for a saved search, from its filters. */
export const nameSearch = (account: string, filters: Record<string, unknown>): Promise<string> => ask(account, NAME_FROM_FILTERS, nameableFilters(filters));

/** The same from a point on the map, for when its address could not be found. */
export const nameSearchArea = (account: string, latitude: number, longitude: number): Promise<string> => ask(account, NAME_FROM_PLACE, { latitude, longitude });
