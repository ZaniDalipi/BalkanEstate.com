import type { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import { getSocketCorsConfig } from '../../middleware/security';
import { setupChatSocket } from '../../modules/messaging/module';
import { setupPropertySocket } from '../../modules/properties/module';
import { setSocketInstance } from '../../infrastructure/realtime/socketInstance';

/** The one Socket.IO server: chat and live listing updates. */
export const createRealtime = (httpServer: HttpServer): Server => {
  const io = new Server(httpServer, { cors: getSocketCorsConfig() });

  // Kept for code that emits outside a socket handler
  setSocketInstance(io);

  setupChatSocket(io);
  setupPropertySocket(io);

  return io;
};
