import type { Server, Socket } from 'socket.io';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { ADMIN_ROOM, userRoom } from '../../../infrastructure/realtime/rooms';
import { hasPermission } from '../../../shared/authorization';
import { isSessionAlive } from '../application/liveSession';
import { createEventBudget } from '../domain/eventBudget';
import { requireAccount, requireEncryption, userOf } from './connectionGuard';
import { listenToConversations } from './conversationEvents';

const SESSION_CHECK_MS = 5 * 60_000;

/** Largest message a browser may send; the events above need a few hundred bytes. */
export const MAX_SOCKET_MESSAGE_BYTES = 32 * 1024;

const limitEvents = (socket: Socket): void => {
  const budget = createEventBudget();
  socket.use((_event, next) => {
    const answer = budget.take();
    if (answer === 'ok') return next();
    if (answer === 'flood') {
      recordSecurityEvent({ type: 'rate_limit.reached', userId: userOf(socket).id, details: { limiter: 'socket.events' } });
      socket.disconnect(true);
    }
    return undefined;
  });
};

const watchSession = (socket: Socket): void => {
  const { id, sv } = userOf(socket);
  const timer = setInterval(() => {
    // A database that cannot be reached for a moment is no reason to throw people out.
    isSessionAlive({ id, sv }).then((alive) => { if (!alive) socket.disconnect(true); }, () => undefined);
  }, SESSION_CHECK_MS);
  timer.unref();
  socket.on('disconnect', () => clearInterval(timer));
};

export const setupRealtime = (io: Server): void => {
  io.use(requireEncryption);
  io.use((socket, next) => void requireAccount(socket, next));
  io.on('connection', (socket) => {
    const { id, role } = userOf(socket);
    void socket.join(userRoom(id));
    if (hasPermission(role, 'feeds.read')) void socket.join(ADMIN_ROOM);
    limitEvents(socket);
    watchSession(socket);
    listenToConversations(socket);
  });
};
