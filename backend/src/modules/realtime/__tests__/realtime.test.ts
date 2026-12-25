import type { Socket } from 'socket.io';
import Conversation from '../../../models/Conversation';
import User from '../../../models/User';
import { signInAs } from '../../../__tests__/security/helpers';
import { endAllSessions, startSession } from '../../identity';
import { isSessionAlive } from '../application/liveSession';
import { createEventBudget } from '../domain/eventBudget';
import { readConversationId, readMarkRead, readTyping } from '../domain/payloads';
import { isEncrypted, requireAccount } from '../presentation/connectionGuard';
import { listenToConversations } from '../presentation/conversationEvents';

const ID = '64b000000000000000000001';
type Handler = (value: unknown) => unknown;

/** The parts of a connection these handlers use. */
const connect = (userId: string, token?: unknown, openConnections = 0) => {
  const handlers = new Map<string, Handler>();
  const heard: [string, string, unknown][] = [];
  const told: [string, unknown][] = [];
  const rooms = new Set<string>();
  const socket = {
    data: { user: { id: userId, role: 'buyer' } }, rooms, handshake: { auth: { token }, headers: {}, secure: false },
    nsp: { in: () => ({ fetchSockets: async () => Array.from({ length: openConnections }) }) },
    on: (event: string, handler: Handler) => { handlers.set(event, handler); },
    emit: (event: string, data: unknown) => { told.push([event, data]); },
    to: (room: string) => ({ emit: (event: string, data: unknown) => { heard.push([room, event, data]); } }),
    join: async (room: string) => { rooms.add(room); }, leave: async (room: string) => { rooms.delete(room); },
  };
  return { socket: socket as unknown as Socket, rooms, heard, told, send: (event: string, value: unknown) => handlers.get(event)!(value) };
};
const open = async (token: unknown, openConnections = 0): Promise<string> => {
  let answer = 'open';
  await requireAccount(connect('', token, openConnections).socket, (error) => { if (error) answer = error.message; });
  return answer;
};

describe('opening a connection', () => {
  it('takes a valid access token only', async () => {
    const person = await signInAs();
    const { accessToken, refreshToken } = await startSession((await User.findById(person.id))!);
    expect(await open(accessToken)).toBe('open');
    for (const wrong of [undefined, '', { $ne: null }, 'forged', refreshToken]) expect(await open(wrong)).toMatch(/^Authentication error/);

    await endAllSessions(person.id, 'test');
    expect(await open(accessToken)).toMatch(/^Authentication error/);
  });

  it('allows a limited number per person', async () => {
    const person = await signInAs();
    expect(await open(person.auth.Authorization.slice(7), 20)).toBe('Too many connections');
  });

  it('recognises encryption that ends at the proxy', () => {
    const over = (headers: Record<string, string>) => isEncrypted({ handshake: { headers, secure: false } } as unknown as Socket);
    expect([over({ 'x-forwarded-proto': 'https,http' }), over({ 'x-forwarded-proto': 'http' }), over({})]).toEqual([true, false, false]);
  });

  it('counts as over once the account signed out everywhere', async () => {
    const person = await signInAs();
    await startSession((await User.findById(person.id))!);
    expect(await isSessionAlive({ id: person.id })).toBe(true);
    await endAllSessions(person.id, 'test');
    expect(await isSessionAlive({ id: person.id })).toBe(false);
  });
});

describe('conversations over a connection', () => {
  it('lets only the two people in, and nobody speak from outside', async () => {
    const [buyer, seller, stranger] = [await signInAs(), await signInAs(), await signInAs()];
    const id = String((await Conversation.create({ buyerId: buyer.id, sellerId: seller.id }))._id);
    const [inside, outside] = [connect(buyer.id), connect(stranger.id)];
    for (const { socket } of [inside, outside]) listenToConversations(socket);

    await inside.send('join-conversation', id);
    await outside.send('join-conversation', id);
    expect(inside.rooms.size).toBe(1);
    expect(outside.rooms.size).toBe(0);
    expect(outside.told).toEqual([['error', { message: 'Conversation not found' }]]);

    outside.send('typing', { conversationId: id, isTyping: true });
    outside.send('mark-read', { conversationId: id, messageIds: [ID] });
    expect(outside.heard).toEqual([]);
    inside.send('typing', { conversationId: id, isTyping: true, userId: stranger.id });
    expect(inside.heard[0][2]).toMatchObject({ userId: buyer.id, isTyping: true });
  });
});

describe('what may be sent', () => {
  it('is checked before it is used', () => {
    expect(readConversationId(ID)).toBe(ID);
    for (const wrong of [null, 5, { $gt: '' }, 'x'.repeat(100), '']) expect(readConversationId(wrong)).toBeNull();
    expect(readTyping({ conversationId: ID, isTyping: 'yes' })).toEqual({ conversationId: ID, isTyping: false });
    expect(readTyping('typing')).toBeNull();
    expect(readMarkRead({ conversationId: ID, messageIds: [ID, 7, 'bad id'] })).toEqual({ conversationId: ID, messageIds: [ID] });
    expect(readMarkRead({ conversationId: ID, messageIds: Array(500).fill(ID) })).toBeNull();
  });

  it('is limited per connection', () => {
    const budget = createEventBudget(2, 1000);
    expect([0, 1, 2].map((now) => budget.take(now))).toEqual(['ok', 'ok', 'over']);
    for (let i = 0; i < 18; i += 1) budget.take(3);
    expect(budget.take(4)).toBe('flood');
    expect(budget.take(1500)).toBe('ok');
  });
});
