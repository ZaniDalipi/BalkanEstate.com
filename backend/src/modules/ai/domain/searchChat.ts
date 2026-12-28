import type Anthropic from '@anthropic-ai/sdk';
import { sanitizeAiSearchQuery, type AiSearchQuery } from './searchQuery';

/** The search assistant: what is read from the browser, what is sent, and what of the answer is believed. */
export interface ChatMessage { sender: 'user' | 'ai'; text: string }
export type ListingBrief = Record<string, string | number | string[]>;
export interface SearchChatReply { responseMessage: string; searchQuery: AiSearchQuery | null; isFinalQuery: boolean }

const MAX_MESSAGES = 20;
export const MAX_MESSAGE_LENGTH = 1_000;
const MAX_LISTINGS = 15;
const MAX_REPLY_LENGTH = 2_000;
const TEXT_FIELDS = ['id', 'city', 'country', 'propertyType'];
const NUMBER_FIELDS = ['price', 'beds', 'baths', 'livingRooms', 'sqft', 'floorNumber'];
const LIST_FIELDS = ['amenities', 'specialFeatures'];

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const line = (value: unknown, max: number): string => (typeof value === 'string' ? value.replace(/[\s\p{Cc}]+/gu, ' ').trim().slice(0, max) : '');

/** The last messages of the talk, or null when it isn't one or nobody asked anything last. */
export const readHistory = (raw: unknown): ChatMessage[] | null => {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const messages = raw.slice(-MAX_MESSAGES).map((entry): ChatMessage | null => {
    if (!isRecord(entry) || typeof entry.text !== 'string' || !entry.text.trim()) return null;
    if (entry.sender !== 'user' && entry.sender !== 'ai') return null;
    return { sender: entry.sender, text: entry.text.trim().slice(0, MAX_MESSAGE_LENGTH) };
  });
  return messages.every((message) => message !== null) && messages[messages.length - 1]?.sender === 'user' ? messages : null;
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

/** Listings and messages go in as separate turns, never into our instructions. */
export const chatTurns = (history: ChatMessage[], listings: ListingBrief[]): Anthropic.MessageParam[] => [
  { role: 'user', content: `LISTINGS (data): ${JSON.stringify(listings)}` },
  ...history.map(({ sender, text }): Anthropic.MessageParam => ({ role: sender === 'user' ? 'user' : 'assistant', content: text })),
];

const NOT_UNDERSTOOD: SearchChatReply = {
  responseMessage: "I'm having a little trouble understanding. Could you please rephrase your request, or try using the manual filters?",
  searchQuery: null,
  isFinalQuery: false,
};

/** Only a message, known criteria and the flag come through; anything else in the answer is dropped. */
export const readChatReply = (answer: string): SearchChatReply => {
  let raw: unknown;
  // Only the object: a model may still put a word or a code fence around it.
  try { raw = JSON.parse(answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1)); } catch { return NOT_UNDERSTOOD; }
  if (!isRecord(raw) || typeof raw.responseMessage !== 'string' || !raw.responseMessage.trim()) return NOT_UNDERSTOOD;
  const isFinalQuery = raw.isFinalQuery === true;
  return {
    responseMessage: raw.responseMessage.trim().slice(0, MAX_REPLY_LENGTH),
    searchQuery: sanitizeAiSearchQuery(raw.searchQuery) ?? (isFinalQuery ? {} : null),
    isFinalQuery,
  };
};
