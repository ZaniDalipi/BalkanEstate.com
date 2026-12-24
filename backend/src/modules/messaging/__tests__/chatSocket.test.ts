/** The chat socket: signed-in users only, and only the two people of a conversation. */
import { EventEmitter } from 'events';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import type { Server } from 'socket.io';
import { Conversation } from '../models';
import { setupChatSocket } from '../presentation/chatSocket';

type Next = (error?: Error) => void;

/** The parts of Socket.IO the handlers use, without a network. */
const createIo = () => {
  const guards: Array<(socket: unknown, next: Next) => unknown> = [];
  const io = Object.assign(new EventEmitter(), { use: (g: (typeof guards)[number]) => guards.push(g) });
  setupChatSocket(io as unknown as Server);

  const connect = async (token?: string) => {
    const handlers = new Map<string, (data: unknown) => unknown>();
    const sent: Array<{ to?: string; event: string; data: unknown }> = [];
    const rooms = new Set<string>();
    const socket = {
      id: new Types.ObjectId().toString(), handshake: { auth: { token }, secure: true },
      on: (event: string, handler: (data: unknown) => unknown) => handlers.set(event, handler),
      emit: (event: string, data: unknown) => sent.push({ event, data }),
      to: (room: string) => ({ emit: (event: string, data: unknown) => sent.push({ to: room, event, data }) }),
      join: (room: string) => rooms.add(room), leave: (room: string) => rooms.delete(room), disconnect: jest.fn(),
    };
    for (const guard of guards) {
      const error = await new Promise<Error | undefined>(resolve => { void guard(socket, resolve); });
      if (error) return { error: error.message, rooms, sent, say: async () => undefined };
    }
    io.emit('connection', socket);
    return { rooms, sent, say: async (event: string, data: unknown) => { await handlers.get(event)!(data); } };
  };
  return { connect };
};

const tokenOf = (id: string) => jwt.sign({ id, type: 'access' }, process.env.JWT_SECRET!);

describe('chat socket', () => {
  it('refuses a connection without a valid token', async () => {
    const io = createIo();
    expect((await io.connect()).error).toMatch(/No token/);
    expect((await io.connect('not-a-token')).error).toMatch(/Invalid token/);
    expect((await io.connect(jwt.sign({ id: 'x' }, process.env.JWT_SECRET!, { expiresIn: -5 }))).error).toMatch(/Invalid token/);
  });

  it('lets the two people talk and keeps everybody else out', async () => {
    const [buyer, seller, stranger] = [0, 1, 2].map(() => new Types.ObjectId().toString());
    const conversation = await Conversation.create({ buyerId: buyer, sellerId: seller, propertyId: new Types.ObjectId() });
    const id = String(conversation._id);
    const io = createIo();

    const a = await io.connect(tokenOf(buyer));
    await a.say('join-conversation', id);
    expect(a.rooms).toContain(id);
    await a.say('new-message', { conversationId: id, message: { senderId: buyer, text: 'Hello' } });
    expect(a.sent).toContainEqual(expect.objectContaining({ to: id, event: 'message-received' }));

    const c = await io.connect(tokenOf(stranger));
    await c.say('join-conversation', id);
    await c.say('new-message', { conversationId: id, message: { senderId: stranger, text: 'Hi' } });
    await c.say('typing', { conversationId: id, isTyping: true });
    await c.say('mark-read', { conversationId: id, messageIds: ['1'] });
    expect(c.rooms).not.toContain(id);
    expect(c.sent.map(s => s.event)).toEqual(['error', 'error']);
  });

  it('refuses a message written in the other person’s name', async () => {
    const [buyer, seller] = [0, 1].map(() => new Types.ObjectId().toString());
    const id = String((await Conversation.create({ buyerId: buyer, sellerId: seller, propertyId: new Types.ObjectId() }))._id);
    const a = await createIo().connect(tokenOf(buyer));
    await a.say('join-conversation', id);
    await a.say('new-message', { conversationId: id, message: { senderId: seller, text: 'I accept' } });
    expect(a.sent).toEqual([{ event: 'error', data: { message: 'Sender ID mismatch' } }]);
  });
});
