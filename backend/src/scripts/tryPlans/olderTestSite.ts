import { execFileSync } from 'child_process';

interface Running { pid: number; parent: number; command: string }

const TEST_SITE = /^\S*node\S*\s.*tryPlans[\\/]index\.ts(\s+serve-only)?$/;

const readList = (list: string): Running[] => list.split('\n').flatMap((line) => {
  const found = /^\s*(\d+)\s+(\d+)\s+(.+?)\s*$/.exec(line);
  return found ? [{ pid: Number(found[1]), parent: Number(found[2]), command: found[3] }] : [];
});

/** The test sites in a `ps` list of "pid parent command", without `own` and what started it. Commands such as `-- days 8` are none. */
export const testSitesIn = (list: string, own: number): number[] => {
  const all = readList(list);
  const mine = new Set<number>();
  for (let pid: number | undefined = own; pid && !mine.has(pid); pid = all.find((one) => one.pid === pid)?.parent) mine.add(pid);
  return all.filter(({ pid, command }) => TEST_SITE.test(command) && !mine.has(pid)).map(({ pid }) => pid);
};

const listed = (): number[] => {
  try {
    return testSitesIn(execFileSync('ps', ['-axww', '-o', 'pid=,ppid=,command='], { encoding: 'utf8' }), process.pid);
  } catch { return []; } // Windows has no `ps`: then the taken port is reported as before
};
const send = (pid: number, signal: NodeJS.Signals): void => { try { process.kill(pid, signal); } catch { /* already gone */ } };

/** Stops a test site that still runs in another terminal: it would go on with old code. True when there was one. */
export const stopOlderTestSite = async (): Promise<boolean> => {
  const older = listed();
  if (!older.length) return false;
  older.forEach((pid) => send(pid, 'SIGTERM'));
  for (let tries = 0; tries < 20 && listed().length; tries += 1) await new Promise((resolve) => { setTimeout(resolve, 250); });
  listed().forEach((pid) => send(pid, 'SIGKILL'));
  // Its database stops a moment after it
  await new Promise((resolve) => { setTimeout(resolve, 2500); });
  return true;
};
