/** ai: what other modules may use. Valuations and city market data keep their own prompts and ask Claude through these. */
export { askForJson, isClaudeConfigured } from './infrastructure/claudeClient';
export { SITE_JOBS_ACCOUNT, VISITORS_ACCOUNT } from './domain/spend';
