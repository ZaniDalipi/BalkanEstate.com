// Public surface of the AI module: the text features that run on Claude.
export { isClaudeConfigured } from './infrastructure/claudeClient';
export { sendClaudeError } from './presentation/sendClaudeError';
export { isAnswerLanguage, isCoordinates, placeText } from './domain/requestText';
export { writeNeighbourhoodInsights } from './application/neighbourhoodInsights';
export { analyseListingPhotos } from './application/listingAnalysis';
export { estimateDistances } from './application/distanceEstimate';
export type { LocationContext } from './domain/listingAnalysis';
