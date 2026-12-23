import { describe, expect, it } from 'vitest';
import type { Conversation, Message, Property } from '@/src/shared/types';
import { isOwnMessage, senderIdOf, toMessage } from '../domain/messageMapper';
import { formatRelativeTime } from '../domain/relativeTime';
import { authorOf, notifierName, rowStatus, sellerOf, unreadBadge } from '../domain/participants';
import { inboxState, isPhoneWidth, shouldAutoSelect } from '../domain/inboxLayout';
import { messageBody } from '../data/conversationApi';

const conv = (over: Partial<Conversation> = {}): Conversation => ({
  id: 'c1', propertyId: 'p1', buyerId: 'u1', sellerId: 'u2', messages: [], createdAt: 100,
  isRead: true, buyerUnreadCount: 0, sellerUnreadCount: 0, ...over,
} as Conversation);
const msg = (senderId: string, timestamp = 50): Message => ({ id: 'm', senderId, timestamp, isRead: false });

describe('messages', () => {
  it('maps the server message, taking the sender id from a populated user', () => {
    expect(toMessage({ _id: 'm1', senderId: { id: 'u1', _id: 'x' }, text: 'hi', createdAt: '2026-01-01T00:00:00Z', isRead: true }))
      .toEqual({ id: 'm1', senderId: 'u1', text: 'hi', imageUrl: undefined, encryptedMessage: undefined, encryptedKeys: undefined, iv: undefined, timestamp: Date.parse('2026-01-01T00:00:00Z'), isRead: true });
    expect(toMessage({ id: 'm2', senderId: 'u2', createdAt: 0 }).senderId).toBe('u2');
  });

  it('reads the sender as an id or a populated user, compared as text', () => {
    expect(senderIdOf({ _id: 'a', id: 'b' })).toBe('a');
    expect(senderIdOf({ id: 'b' })).toBe('b');
    expect(senderIdOf(7)).toBe('7');
    expect(senderIdOf(null)).toBeNull();
    expect(isOwnMessage({ senderId: { _id: 'u1' } as unknown as string }, 'u1')).toBe(true);
    expect(isOwnMessage(msg('u2'), 'u1')).toBe(false);
  });

  it('sends only the fields that are set', () => {
    expect(messageBody({ text: '', imageUrl: 'x' })).toEqual({ imageUrl: 'x' });
    expect(messageBody({ text: 'a', iv: 'v' })).toEqual({ text: 'a', iv: 'v' });
  });
});

describe('time labels', () => {
  const now = Date.parse('2026-03-10T12:00:00Z');
  it('counts minutes and hours, then names the day', () => {
    expect(formatRelativeTime(undefined, now)).toBe('');
    expect(formatRelativeTime('nonsense', now)).toBe('');
    expect(formatRelativeTime(now - 30_000, now)).toBe('now');
    expect(formatRelativeTime(now - 5 * 60_000, now)).toBe('5m');
    expect(formatRelativeTime(now - 3 * 3_600_000, now)).toBe('3h');
    expect(formatRelativeTime(now - 2 * 86_400_000, now)).toBe(new Date(now - 2 * 86_400_000).toLocaleDateString(undefined, { weekday: 'short' }));
  });
});

describe('participants and rows', () => {
  const property = { sellerId: 'u9', seller: { name: 'Prop Seller' } } as unknown as Property;

  it('finds the seller on the conversation, else on the property', () => {
    expect(sellerOf(conv(), property)).toMatchObject({ id: 'u2', name: 'Prop Seller' });
    expect(sellerOf(conv({ sellerId: '' }), property).id).toBe('u9');
    expect(sellerOf(conv({ sellerId: '' }), undefined).name).toBe('Seller');
  });

  it('shows the other side as the author of their messages', () => {
    expect(authorOf(conv({ buyer: { id: 'u1', name: 'B' } }), property, 'u1').name).toBe('Prop Seller');
    expect(authorOf(conv(), property, 'u2').name).toBe('Buyer');
    expect(notifierName(conv(), undefined, 'u2')).toBe('User');
    expect(notifierName(conv(), undefined, 'u1')).toBe('Someone');
  });

  it("reads my unread count and their read state from my side", () => {
    const asBuyer = rowStatus(conv({ buyerUnreadCount: 2, sellerUnreadCount: 0, lastMessage: msg('u1') }), 'u1');
    expect(asBuyer).toMatchObject({ unreadCount: 2, hasUnread: true, lastMessageByMe: true, messageRead: true, timestamp: 50 });
    const asSeller = rowStatus(conv({ buyerUnreadCount: 1, sellerUnreadCount: 0, messages: [msg('u1', 70)] }), 'u2');
    expect(asSeller).toMatchObject({ unreadCount: 0, lastMessageByMe: false, messageRead: false, timestamp: 70 });
    expect(rowStatus(conv(), 'u1')).toMatchObject({ lastMessage: null, timestamp: 100 });
    expect(unreadBadge(99)).toBe('99');
    expect(unreadBadge(100)).toBe('99+');
  });
});

describe('inbox layout', () => {
  it('splits phone and wider screens at 768px and opens the first conversation only on the wider', () => {
    expect(isPhoneWidth(767)).toBe(true);
    expect(isPhoneWidth(768)).toBe(false);
    expect(shouldAutoSelect(false, null, 2, null)).toBe(true);
    expect(shouldAutoSelect(true, null, 2, null)).toBe(false);
    expect(shouldAutoSelect(false, 'c1', 2, null)).toBe(false);
    expect(shouldAutoSelect(false, null, 2, 'c2')).toBe(false);
  });

  it('picks the page state', () => {
    expect(inboxState(false, 3, null)).toBe('signed-out');
    expect(inboxState(true, 0, null)).toBe('empty');
    expect(inboxState(true, 0, 'c1')).toBe('creating');
    expect(inboxState(true, 1, null)).toBe('panes');
  });
});
