/** What of the search chat is read from the browser: the last messages, and a few facts of each listing. */
export interface ChatMessage { sender: 'user' | 'ai'; text: string }
export type ListingBrief = Record<string, string | number | string[]>;

const MAX_MESSAGES = 20;
export const MAX_MESSAGE_LENGTH = 1_000;
const MAX_LISTINGS = 15;
const TEXT_FIELDS = ['id', 'city', 'country', 'propertyType'];
const NUMBER_FIELDS = ['price', 'beds', 'baths', 'livingRooms', 'sqft', 'floorNumber'];
const LIST_FIELDS = ['amenities', 'specialFeatures'];

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const line = (value: unknown, max: number): string => (typeof value === 'string' ? value.replace(/[\s\p{Cc}]+/gu, ' ').trim().slice(0, max) : '');

/** The last messages of the talk, or null when it isn't one. */
export const readHistory = (raw: unknown): ChatMessage[] | null => {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const messages = raw.slice(-MAX_MESSAGES).map((entry): ChatMessage | null => {
    if (!isRecord(entry) || typeof entry.text !== 'string' || !entry.text.trim()) return null;
    if (entry.sender !== 'user' && entry.sender !== 'ai') return null;
    return { sender: entry.sender, text: entry.text.trim().slice(0, MAX_MESSAGE_LENGTH) };
  });
  return messages.every((message) => message !== null) ? messages : null;
};

/** The few facts of a listing the assistant needs; everything else the browser sends is left out. */
const briefOf = (raw: unknown): ListingBrief => {
  const brief: ListingBrief = {};
  if (!isRecord(raw)) return brief;
  for (const field of TEXT_FIELDS) if (line(raw[field], 80)) brief[field] = line(raw[field], 80);
  for (const field of NUMBER_FIELDS) if (Number.isFinite(raw[field])) brief[field] = raw[field] as number;
  for (const field of LIST_FIELDS) {
    const entries = Array.isArray(raw[field]) ? (raw[field] as unknown[]).slice(0, 20).map((entry) => line(entry, 40)).filter(Boolean) : [];
    if (entries.length > 0) brief[field] = entries;
  }
  return brief;
};

export const readListings = (raw: unknown): ListingBrief[] | null =>
  Array.isArray(raw) ? raw.slice(0, MAX_LISTINGS).map(briefOf).filter((brief) => Object.keys(brief).length > 0) : null;
