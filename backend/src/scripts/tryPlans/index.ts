import { DATABASE_URL } from './environment';
import mongoose from 'mongoose';
import { limitQueryTime } from '../../infrastructure/database/queryTimeout';

/**
 * `npm run try:plans` starts the site's server with an empty database in memory
 * and the test accounts. `npm run try:plans -- <command>`, in another terminal,
 * lets time pass or makes a payment. See docs/testing/AGENCY_PLANS_TEST_CASES.md.
 */

/** The site's own log lines while everything is prepared or changed would hide what matters here. */
const quietly = async <T>(work: () => Promise<T>): Promise<T> => {
  const { log, info, warn, debug } = console;
  const nothing = (): void => undefined;
  Object.assign(console, { log: nothing, info: nothing, warn: nothing, debug: nothing });
  try { return await work(); } finally { Object.assign(console, { log, info, warn, debug }); }
};

/** Emails are only written to the log here, so there is no mail provider to space them out for. */
const sendMailAtOnce = async (): Promise<void> => {
  const { MailQueue } = await import('../../services/mailQueue');
  MailQueue.prototype.add = (send) => send();
};

const say = (text: string): void => { process.stdout.write(`${text}\n`); };

const prepareSite = async () => {
  await sendMailAtOnce();
  const [{ startDatabase }, { startPhotoStore }, { prepare }, { ACCOUNTS, PASSWORD }] = await Promise.all([import('./database'), import('./photoStore'), import('./prepare'), import('./accounts')]);
  await startDatabase();
  await startPhotoStore();
  await mongoose.connect(DATABASE_URL);
  await prepare();
  return { ACCOUNTS, PASSWORD };
};

const start = async (): Promise<void> => {
  say('Preparing the test site …');
  const { ACCOUNTS, PASSWORD } = await quietly(prepareSite);
  await import('../../server');
  setTimeout(() => {
    say(`\nReady. ${ACCOUNTS.length} accounts; everybody's password is ${PASSWORD}`);
    say('Now the website, in a second terminal, in the main folder of the project:');
    say('  npm run try:plans');
    say('Then open http://localhost:3000 and sign in as, for example, adria@try.test');
    say('For time and payments, in a third terminal in backend: npm run try:plans -- help\nStop with Ctrl+C; the next start begins again from zero.\n');
  }, 3000);
};

const run = async (name: string, args: string[]): Promise<void> => {
  const { COMMANDS } = await quietly(() => import('./commands'));
  const command = COMMANDS[name];
  if (!command) { say(`npm run try:plans -- <command>\n\n${Object.values(COMMANDS).map(({ does }) => `  ${does}`).join('\n')}`); return; }
  try {
    await mongoose.connect(DATABASE_URL, { serverSelectionTimeoutMS: 3000 });
  } catch {
    throw new Error('The test site is not running. Start it first with: npm run try:plans');
  }
  await sendMailAtOnce();
  await quietly(() => command.run(say, args));
};

limitQueryTime();
const [name, ...args] = process.argv.slice(2);
(name ? run(name, args).finally(() => mongoose.disconnect()) : start())
  .then(() => { if (name) process.exit(0); })
  .catch((error: unknown) => { say(`\n${error instanceof Error ? error.message : String(error)}\n`); process.exit(1); });
