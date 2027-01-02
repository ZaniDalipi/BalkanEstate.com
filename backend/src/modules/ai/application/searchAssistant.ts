import { CHAT_INSTRUCTIONS, chatPrompt, readChatReply, type AiChatResponse, type ChatMessage } from '../domain/searchAssistant';
import { areaNamePrompt, searchNamePrompt } from '../domain/searchName';
import { askForText } from '../infrastructure/claudeClient';

/** The next reply of the property search chat, with the search it understood. */
export const replyToSearchChat = async (
  history: ChatMessage[],
  properties: Record<string, unknown>[],
  account: string,
): Promise<AiChatResponse> =>
  readChatReply(await askForText({
    feature: 'search chat', account, instructions: CHAT_INSTRUCTIONS, content: chatPrompt(history, properties),
  }));

/** A short name for a saved search, from its filters. */
export const nameSearch = (filters: Record<string, unknown>, account: string): Promise<string> =>
  askForText({ feature: 'search name', account, content: searchNamePrompt(filters) });

/** A short name for the area around a point, for when the map can't name it. */
export const nameArea = (lat: number, lng: number, account: string): Promise<string> =>
  askForText({ feature: 'area name', account, content: areaNamePrompt(lat, lng) });
