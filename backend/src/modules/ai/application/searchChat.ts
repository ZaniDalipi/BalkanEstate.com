import { chatTurns, readChatReply, type ChatMessage, type ListingBrief, type SearchChatReply } from '../domain/searchChat';
import { SEARCH_CHAT_INSTRUCTIONS } from '../domain/searchChatPrompt';
import { askForText, WAITING_TIMEOUT_MS } from '../infrastructure/claudeClient';

/** The answer is asked for as text: a search has more optional fields than a JSON schema of the API is meant for. */
export const replyToSearch = async (account: string, history: ChatMessage[], listings: ListingBrief[]): Promise<SearchChatReply> =>
  readChatReply(await askForText({
    feature: 'search chat', account, instructions: SEARCH_CHAT_INSTRUCTIONS, content: { turns: chatTurns(history, listings) }, timeoutMs: WAITING_TIMEOUT_MS,
  }));
