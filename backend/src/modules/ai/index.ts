// Public surface of the AI module: Claude (all texts), Google AI (room pictures).
export { isClaudeConfigured } from './infrastructure/claudeClient';
export { sendClaudeError } from './presentation/sendClaudeError';
export { isAnswerLanguage, isCoordinates, placeText } from './domain/requestText';
export { writeNeighbourhoodInsights } from './application/neighbourhoodInsights';
export { analyseListingPhotos } from './application/listingAnalysis';
export { estimateDistances } from './application/distanceEstimate';
export type { LocationContext } from './domain/listingAnalysis';
export { nameSearch, nameSearchArea } from './application/searchName';
export { valuationOpinion } from './application/valuationInsight';
export { type CityFigures } from './domain/cityFigures';
export { estimateCityFigures } from './application/cityFigures';
export { gemini, isGeminiConfigured } from './infrastructure/geminiClient';
export { GEMINI_OFF_MESSAGE, isGeminiAllowed } from './domain/geminiAccess';
export { retryWithBackoff } from './infrastructure/geminiRetry';
export { AiDailyLimitError } from './domain/dailyLimit';
export { generateSearchName } from './presentation/searchController';
export { takeGeminiCall } from './infrastructure/geminiGuard';
