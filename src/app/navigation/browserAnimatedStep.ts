interface PopstateInput {
  /** `PopStateEvent.hasUAVisualTransition`; undefined in browsers without it. */
  hasUAVisualTransition: boolean | undefined;
  /** One of the app's own back buttons (or its swipe) asked for this step. */
  askedByApp: boolean;
  isIOS: boolean;
}

/**
 * Whether the browser has already slid the pages for this history step. Older
 * iOS versions cannot say, so there every step the app did not ask for counts
 * as the edge swipe: no motion beats the same page sliding in twice.
 */
export function browserAnimatedStep({ hasUAVisualTransition, askedByApp, isIOS }: PopstateInput): boolean {
  if (hasUAVisualTransition !== undefined) return hasUAVisualTransition;
  return isIOS && !askedByApp;
}
