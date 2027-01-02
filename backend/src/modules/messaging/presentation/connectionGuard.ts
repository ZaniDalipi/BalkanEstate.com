import type { Socket } from 'socket.io';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { userRoom } from '../../../infrastructure/realtime/rooms';
import { authenticateToken } from '../../identity';

const MAX_CONNECTIONS_PER_USER = 20;

export interface ConnectedUser { id: string; role: string; sv?: number }

export const userOf = (socket: Socket): ConnectedUser => (socket.data as { user: ConnectedUser }).user;

/** The site runs behind a proxy that ends TLS, so the proxy's word counts next to the socket's own. */
export const isEncrypted = (socket: Pick<Socket, 'handshake'>): boolean => {
  const forwarded = socket.handshake.headers['x-forwarded-proto'];
  const protocol = String(Array.isArray(forwarded) ? forwarded[0] : forwarded ?? '').split(',')[0].trim();
  return socket.handshake.secure || protocol === 'https' || protocol === 'wss';
};

export const requireEncryption = (socket: Socket, next: (error?: Error) => void): void => {
  if (process.env.NODE_ENV === 'production' && !isEncrypted(socket)) next(new Error('Security error: Encrypted connection (wss://) required'));
  else next();
};

/** The same token rules as every request: a revoked, expired or refresh token opens nothing. */
export const requireAccount = async (socket: Socket, next: (error?: Error) => void): Promise<void> => {
  try {
    const token: unknown = socket.handshake.auth?.token;
    if (typeof token !== 'string' || !token) return next(new Error('Authentication error: No token provided'));
    const identity = await authenticateToken(token);
    if (identity.ok === false) return next(new Error('Authentication error: Invalid token'));

    const id = String(identity.user._id);
    const open = await socket.nsp.in(userRoom(id)).fetchSockets();
    if (open.length >= MAX_CONNECTIONS_PER_USER) {
      recordSecurityEvent({ type: 'rate_limit.reached', userId: id, details: { limiter: 'socket.connections' } });
      return next(new Error('Too many connections'));
    }
    const user: ConnectedUser = { id, role: identity.user.role, sv: identity.claims.sv };
    socket.data = { user };
    return next();
  } catch {
    return next(new Error('Authentication error: Invalid token'));
  }
};
