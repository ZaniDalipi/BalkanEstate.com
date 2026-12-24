/** Everything the product asks of Gemini. */
export {
  type ImageTag,
  type PropertyAnalysisResult,
  type LocationContext,
  generateDescriptionFromImages,
} from './gemini/listingFromPhotos';
export {
  type DistanceCalculationResult,
  getNeighborhoodInsights,
  calculatePropertyDistances,
} from './gemini/neighborhood';
export {
  nearestSupportedAspectRatio,
  restyleOutputSize,
  resolveDisclaimerFontPath,
  addDisclaimerCaption,
} from './gemini/restyleImage';
export {
  type RoomStyleResult,
  type RestyleFailureReason,
  RestyleError,
  restyleFailureReason,
  restyleRoomImage,
} from './gemini/roomRestyle';
export { type AiChatResponse, getAiChatResponse } from './gemini/searchChat';
export { generateSearchName, generateSearchNameFromCoords } from './gemini/searchNames';
