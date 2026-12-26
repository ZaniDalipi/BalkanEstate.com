import type { Socket } from 'socket.io-client';

const FIRST_WAIT_MS = 2_000;
const LONGEST_WAIT_MS = 60_000;

type Connection = Pick<Socket, 'on' | 'connect' | 'active'>;

/**
 * socket.io comes back by itself after a lost network, but not when the server
 * turned the connection away: after a night in standby the token has run out,
 * and live messages would stay off until the page is reloaded. This gets a new
 * token and tries again, waiting longer each time. Returns how to stop.
 */
export const retryWhenTurnedAway = (connection: Connection, ensureToken: () => Promise<boolean>): (() => void) => {
  let refusals = 0;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const tryLater = (): void => {
    if (stopped || connection.active) return;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const ready = await ensureToken().catch(() => false);
      if (stopped) return;
      if (ready) connection.connect();
      else tryLater();
    }, Math.min(LONGEST_WAIT_MS, FIRST_WAIT_MS * 2 ** refusals));
    refusals += 1;
  };

  connection.on('connect', () => { refusals = 0; });
  connection.on('connect_error', tryLater);
  connection.on('disconnect', tryLater);
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
};
