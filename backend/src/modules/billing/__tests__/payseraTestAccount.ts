import { createHash } from 'crypto';

/** A made-up Paysera project. Imported before the service, which reads its settings once. */
export const PROJECT = '111111';
const PASSWORD = 'made-up-for-tests';
process.env.PAYSERA_PROJECT_ID = PROJECT;
process.env.PAYSERA_SIGN_PASSWORD = PASSWORD;

/** A message signed as Paysera signs it. */
export const signedNotice = (fields: Record<string, string | number>): { data: string; ss1: string } => {
  const query = new URLSearchParams(Object.entries({ projectid: PROJECT, status: 1, paycurrency: 'EUR', requestid: 'req-1', test: 1, ...fields }).map(([k, v]): [string, string] => [k, String(v)]));
  const data = Buffer.from(query.toString()).toString('base64').replace(/\+/g, '-').replace(/\//g, '_');
  return { data, ss1: createHash('md5').update(data + PASSWORD).digest('hex') };
};
