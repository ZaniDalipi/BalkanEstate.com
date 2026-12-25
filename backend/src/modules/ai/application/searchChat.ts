import { chatTurns, readChatReply, SEARCH_CHAT_SCHEMA, type ChatMessage, type ListingBrief, type SearchChatReply } from '../domain/searchChat';
import { SEARCH_CHAT_INSTRUCTIONS } from '../domain/searchChatPrompt';
import { askGemini } from '../infrastructure/geminiClient';

/** Models think within this limit too, so it is well above the length of an answer. */
const MAX_TOKENS = 8_192;

export const replyToSearch = async (account: string, history: ChatMessage[], listings: ListingBrief[]): Promise<SearchChatReply> =>
  readChatReply(await askGemini({
    account, instructions: SEARCH_CHAT_INSTRUCTIONS, input: chatTurns(history, listings), schema: SEARCH_CHAT_SCHEMA, maxOutputTokens: MAX_TOKENS,
  }));
