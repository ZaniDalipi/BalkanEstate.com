/**
 * agents: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { addAgentReview, getAllAgents, getSavedAgents, getTopAgents, updateAgentProfile } from './data/agentApi';
export { calcScore, getAchievementBadge, SCORING_METRIC_DEFS } from './domain/agentScoring';
export { AGENT_QUICK_SEARCHES } from './domain/agentSearch';
export type { AgentQuickSearch, AgentSearchField } from './domain/agentSearch';
