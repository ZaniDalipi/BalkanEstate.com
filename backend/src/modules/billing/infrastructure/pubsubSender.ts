import { google } from 'googleapis';

/**
 * Google Play messages arrive through a Pub/Sub push subscription that signs
 * in as a service account. Without both settings nothing is accepted.
 */
const client = new google.auth.OAuth2();

export const isFromOurPubsub = async (authorization: unknown): Promise<boolean> => {
  const audience = process.env.GOOGLE_PLAY_PUBSUB_AUDIENCE;
  const account = process.env.GOOGLE_PLAY_PUBSUB_SERVICE_ACCOUNT;
  const token = typeof authorization === 'string' && authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  if (!audience || !account || !token) return false;
  try {
    const claims = (await client.verifyIdToken({ idToken: token, audience })).getPayload();
    return claims?.email_verified === true && claims.email === account;
  } catch {
    return false;
  }
};
