process.env.SKIP_TEST_DB = 'true';

import { createServer, get, type Server as HttpServer } from 'http';
import type { AddressInfo } from 'net';
import mongoose from 'mongoose';
import { schedule } from 'node-cron';
import { Server } from 'socket.io';
import { closeResources } from '../server/gracefulShutdown';

const listen = (server: HttpServer) =>
  new Promise<number>(resolve => server.listen(0, () => resolve((server.address() as AddressInfo).port)));

describe('graceful shutdown', () => {
  it('answers the running request, then closes schedules, sockets, port and database', async () => {
    const disconnect = jest.spyOn(mongoose, 'disconnect').mockResolvedValue(undefined);
    const task = schedule('0 0 1 1 *', () => undefined);
    let finish: () => void = () => undefined;
    const started = new Promise<void>(resolveStarted => {
      finish = resolveStarted;
    });
    const httpServer = createServer((_req, res) => {
      finish();
      setTimeout(() => res.end('done'), 100);
    });
    const io = new Server(httpServer);
    const port = await listen(httpServer);

    const answer = new Promise<string>((resolve, reject) => {
      get({ port, agent: false }, res => {
        let body = '';
        res.on('data', chunk => (body += chunk));
        res.on('end', () => resolve(body));
      }).on('error', reject);
    });
    await started;
    await closeResources({ httpServer, io });

    await expect(answer).resolves.toBe('done');
    expect(httpServer.listening).toBe(false);
    expect(task.getStatus()).toBe('stopped');
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
