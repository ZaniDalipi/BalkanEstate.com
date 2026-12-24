// Public surface of the AI module: the text features that run on Claude.
// `askForJson` is for the services that still keep their own prompts (valuations, city market data).
export { isClaudeConfigured, askForJson } from './infrastructure/claudeClient';
export { writeNeighbourhoodInsights } from './application/neighbourhoodInsights';
export { analyseListingPhotos } from './application/listingAnalysis';
export { estimateDistances } from './application/distanceEstimate';
export { replyToSearchChat, nameSearch, nameArea } from './application/searchAssistant';
export type { LocationContext } from './domain/listingAnalysis';
