/** What still runs on Gemini: the room styler. The text features run on Claude (claudeClient). */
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
