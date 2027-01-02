import type { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import { getSocketCorsConfig } from '../../middleware/security';
import { MAX_SOCKET_MESSAGE_BYTES, setupRealtime } from '../../modules/messaging/module';
import { setupPropertySocket } from '../../modules/properties/module';
import { setSocketInstance } from '../../infrastructure/realtime/socketInstance';

/** The one Socket.IO server: signed-in connections, private rooms, chat and live listing updates. */
export const createRealtime = (httpServer: HttpServer): Server => {
  const io = new Server(httpServer, { cors: getSocketCorsConfig(), maxHttpBufferSize: MAX_SOCKET_MESSAGE_BYTES });

  // Kept for code that emits outside a socket handler
  setSocketInstance(io);

  // Sign-in, private rooms and limits for every connection
  setupRealtime(io);
  setupPropertySocket(io);

  return io;
};
