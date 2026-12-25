/** Addresses that are called with POST but change nothing: they only show how something will look. */
const LOOKS_ONLY = [
  /^\/email-configs\/[^/]+\/preview$/,
  /^\/email-templates\/preview\/[^/]+$/,
  /^\/listing-sources\/[^/]+\/preview$/,
];
/** Asks for a code of the acting admin's own app by itself. */
const ASKS_ITSELF = [/^\/users\/[^/]+\/two-step\/reset$/];

/**
 * Whether an admin has to prove who they are again. `path` is the part behind
 * `/api/admin`. Everything that is not reading counts as a change, so a new
 * address asks until somebody decides that it need not.
 */
export const needsConfirmation = (method: string, path: string): boolean => {
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return false;
  const address = path.split('?')[0].replace(/\/+$/, '');
  return ![...LOOKS_ONLY, ...ASKS_ITSELF].some((pattern) => pattern.test(address));
};
