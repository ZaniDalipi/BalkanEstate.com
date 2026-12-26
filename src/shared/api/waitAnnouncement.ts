/** Sent on `window` when the server asks for a pause; `detail` is the error. */
export const WAIT_EVENT = 'too-many-requests';

/** These forms show the wait themselves. */
const SHOWN_IN_PLACE = /^\/auth\/(login|signup|two-step|confirm-change|verify-password)/;
/** Sent by the page, not by the person looking at it. */
const UNSEEN = /\/(track|impression|click|duration|view|refresh-token)$/;

/** Tells the app that something a person did has to wait, wherever they did it. */
export const announceWait = (endpoint: string, method: string, error: { code?: string | null }): void => {
  const path = endpoint.split('?')[0];
  if (error.code !== 'RATE_LIMITED' || method === 'GET' || SHOWN_IN_PLACE.test(path) || UNSEEN.test(path)) return;
  window.dispatchEvent(new CustomEvent(WAIT_EVENT, { detail: error }));
};
