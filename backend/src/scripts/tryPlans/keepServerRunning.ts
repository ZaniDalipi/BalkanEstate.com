import { spawn, type ChildProcess } from 'child_process';
import fs from 'fs';
import path from 'path';
import { belongsToServer, SERVE } from './serverFiles';

const SOURCES = path.resolve(__dirname, '../..');
/** Needs the database, so an answer means that the whole site is ready. */
const READY = 'http://127.0.0.1:5001/api/products';
/** A `git pull` changes many files at once: wait until it is done. */
const QUIET_MS = 1000;
const START_MS = 120_000;

const pause = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms); });

const answers = async (): Promise<boolean> => {
  try { return (await fetch(READY, { signal: AbortSignal.timeout(2000) })).ok; } catch { return false; }
};

/** Runs the server in its own process and starts it again when its code changes; an old server misses new pages and rules. */
export const keepServerRunning = async (script: string, say: (text: string) => void): Promise<void> => {
  let server: ChildProcess;
  let timer: NodeJS.Timeout | undefined;
  let busy = false;
  let changedAgain = false;

  const launch = async (): Promise<boolean> => {
    const mine = spawn(process.execPath, ['-r', 'ts-node/register/transpile-only', script, SERVE], { stdio: ['ignore', 'inherit', 'inherit'] });
    server = mine;
    for (const end = Date.now() + START_MS; Date.now() < end && mine.exitCode === null; await pause(500)) if (await answers()) return mine.exitCode === null;
    return false;
  };
  const stop = async (): Promise<void> => {
    if (server.exitCode !== null || server.signalCode !== null) return;
    const gone = new Promise<void>((resolve) => { server.once('exit', () => resolve()); });
    server.kill('SIGTERM');
    const force = setTimeout(() => server.kill('SIGKILL'), 5000);
    await gone;
    clearTimeout(force);
  };
  const restart = async (): Promise<void> => {
    if (busy) { changedAgain = true; return; }
    busy = true;
    do {
      changedAgain = false;
      say('\nThe code has changed. The server starts again; your test data stays …');
      await stop();
      say(await launch() ? 'Ready again, with the new code.\n' : 'The new code does not start; the reason is above. It tries again at the next change. After a change of packages, run npm install first.\n');
    } while (changedAgain);
    busy = false;
  };

  process.once('exit', () => { server?.kill('SIGKILL'); });
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => process.exit(0));
  if (await answers()) throw new Error('Another server already runs on port 5001. Stop that one first, then start again.');
  if (!await launch()) throw new Error('The server did not start; the reason is above.');
  fs.watch(SOURCES, { recursive: true }, (_event, file) => {
    if (!file || !belongsToServer(file.toString())) return;
    clearTimeout(timer);
    timer = setTimeout(() => { void restart(); }, QUIET_MS);
  });
};
