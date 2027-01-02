import { DATABASE_URL } from './environment';
import mongoose from 'mongoose';
import { SERVE } from './serverFiles';
import { limitQueryTime } from '../../infrastructure/database/queryTimeout';

/**
 * `npm run try:plans` starts the site's server with an empty database in memory
 * and the test accounts. `npm run try:plans -- <command>`, in another terminal,
 * lets time pass or makes a payment. See docs/testing/AGENCY_PLANS_TEST_CASES.md.
 */

const say = (text: string): void => { process.stdout.write(`${text}\n`); };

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

/** Invoices and codes go into a folder instead of to somebody: the email as a page, and its PDF. */
const keepPlanMail = async (): Promise<void> => {
  const [{ default: emailService }, { keepMail, MAIL_FOLDER }] = await Promise.all([import('../../services/emailService'), import('./mailFolder')]);
  Object.defineProperty(emailService, 'isConfigured', { get: () => true });
  emailService.sendEmailDirect = async (mail) => say(`\n✉ To ${mail.to}: ${mail.subject}\n  ${(await keepMail(mail)).join('\n  ')}\n  (folder ${MAIL_FOLDER})`);
};

/** The admin here signs in with the password alone. Only this process does so: the real site keeps its second step. */
const signInWithoutSecondStep = async (): Promise<void> => {
  const [entry, { startSession, deviceOf }, { setRefreshTokenCookie }] = await Promise.all([
    import('../../modules/identity/presentation/openSession'), import('../../modules/identity/application/sessions'), import('../../utils/cookieUtils'),
  ]);
  const openSession: typeof entry.openSession = async (user, req, res) => {
    const tokens = await startSession(user, deviceOf(req), { secondStep: true });
    setRefreshTokenCookie(res, tokens.refreshToken);
    return { ok: true, accessToken: tokens.accessToken };
  };
  Object.assign(entry, { openSession });
};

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
  const { stopOlderTestSite } = await import('./olderTestSite');
  if (await stopOlderTestSite()) say('An older test site was still running. It is stopped, this one takes its place.');
  say('Preparing the test site …');
  const { ACCOUNTS, PASSWORD } = await quietly(prepareSite);
  await mongoose.disconnect();
  const { keepServerRunning } = await import('./keepServerRunning');
  await keepServerRunning(__filename, say);
  say(`\nReady. ${ACCOUNTS.length} accounts; everybody's password is ${PASSWORD}`);
  say('Now the website, in a second terminal, in the main folder of the project:');
  say('  npm run try:plans');
  say('Then open http://localhost:3000 and sign in as, for example, adria@try.test');
  say('For time and payments, in a third terminal in backend: npm run try:plans -- help');
  say('New code (git pull) is used by itself and the test data stays. Stop with Ctrl+C; the next start begins again from zero.\n');
};

/** The site's server alone, for the database and photos that `start` keeps. */
const serve = async (): Promise<void> => {
  await sendMailAtOnce();
  await signInWithoutSecondStep();
  await keepPlanMail();
  await import('../../server');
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
const isCommand = !!name && name !== SERVE;
(isCommand ? run(name, args).finally(() => mongoose.disconnect()) : name === SERVE ? serve() : start())
  .then(() => { if (isCommand) process.exit(0); })
  .catch((error: unknown) => { say(`\n${error instanceof Error ? error.message : String(error)}\n`); process.exit(1); });
