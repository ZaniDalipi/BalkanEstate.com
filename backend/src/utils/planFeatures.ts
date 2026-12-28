/** "3 AI chat messages", "Unlimited AI chat (no spam)", "{aiMessagesLimit} AI messages per month": the AI search assistant, which is gone. */
const AI_CHAT_LINE = /^(unlimited|\d+|\{aiMessagesLimit\})?\s*AI\s+(chat(\s+messages?)?|messages?)(\s+per\s+month|\s*\/\s*month)?(\s*\(no spam\))?$/i;

/** A plan's feature lines without what the app no longer has. Plans live in the database and may still list it. */
export const currentPlanFeatures = (features: readonly string[] | undefined): string[] =>
  (features ?? []).filter((line) => !AI_CHAT_LINE.test(line.trim()));
