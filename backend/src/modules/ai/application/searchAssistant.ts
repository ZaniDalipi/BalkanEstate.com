import type { ChatMessage, ListingBrief } from '../domain/chatInput';
import { CHAT_INSTRUCTIONS, chatPrompt, readChatReply, type AiChatResponse } from '../domain/searchAssistant';
import { areaNamePrompt, readName, searchNamePrompt } from '../domain/searchName';
import { askForText } from '../infrastructure/claudeClient';

/** The next reply of the property search chat, with the search it understood. */
export const replyToSearchChat = async (
  history: ChatMessage[],
  listings: ListingBrief[],
  account: string,
): Promise<AiChatResponse> =>
  readChatReply(await askForText({
    feature: 'search chat', account, instructions: CHAT_INSTRUCTIONS, content: chatPrompt(history, listings),
  }));

/** A short name for a saved search, from its filters. */
export const nameSearch = async (filters: Record<string, unknown>, account: string): Promise<string> =>
  readName(await askForText({ feature: 'search name', account, content: searchNamePrompt(filters) }));

/** A short name for the area around a point, for when the map can't name it. */
export const nameArea = async (lat: number, lng: number, account: string): Promise<string> =>
  readName(await askForText({ feature: 'area name', account, content: areaNamePrompt(lat, lng) }));
