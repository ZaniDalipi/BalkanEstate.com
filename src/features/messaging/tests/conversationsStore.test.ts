/**
 * The conversation list, moved out of the app-wide reducer: the same
 * assertions the reducer's characterization test made, against the store.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import type { Conversation, Message } from '@/src/shared/types';
import { conversationActions as act, conversationsNow, resetConversations, unreadTotal } from '@/src/features/messaging';

const msg = (id: string) => ({ id, text: 'hi', senderId: 'u2' }) as unknown as Message;
const conv = (id: string, over: Partial<Conversation> = {}) =>
  ({ id, propertyId: 'p1', buyerId: 'u1', sellerId: 's1', participants: ['u1', 's1'], messages: [], buyerUnreadCount: 2, sellerUnreadCount: 3, ...over }) as unknown as Conversation;
const ids = () => conversationsNow().conversations.map((c) => c.id);

beforeEach(() => resetConversations());

describe('the conversations store', () => {
  it('adds a conversation once, deletes it and clears the active one', () => {
    act.setAll([conv('c1')]);
    act.add(conv('c2'));
    expect(ids()).toEqual(['c2', 'c1']);
    const before = conversationsNow().conversations;
    act.add(conv('c1'));
    expect(conversationsNow().conversations).toBe(before);
    act.setActive('c2');
    act.remove('c2');
    expect(conversationsNow().activeConversationId).toBeNull();
    expect(ids()).toEqual(['c1']);
    act.add(conv('c2'));
    act.setActive('c1');
    act.remove('c2');
    expect(conversationsNow().activeConversationId).toBe('c1');
    act.setActive('c9');
    expect(conversationsNow().activeConversationId).toBe('c9');
  });

  it('adds a message once', () => {
    act.setAll([conv('c1')]);
    act.addMessage('c1', msg('m1'));
    act.addMessage('c1', msg('m1'));
    expect(conversationsNow().conversations[0].messages.map((m) => m.id)).toEqual(['m1']);
  });

  it('marks a conversation read for the buyer or the seller', () => {
    const c = conv('c1', { messages: [{ ...msg('m1'), isRead: false }] as Message[] });
    act.setAll([c]);
    act.markRead('c1', 'u1');
    expect(conversationsNow().conversations[0]).toMatchObject({ buyerUnreadCount: 0, sellerUnreadCount: 3, messages: [{ isRead: true }] });
    act.setAll([c]);
    act.markRead('c1', 's1');
    expect(conversationsNow().conversations[0]).toMatchObject({ buyerUnreadCount: 2, sellerUnreadCount: 0 });
  });

  it('counts an unread message for the right side', () => {
    act.setAll([conv('c1')]);
    act.countUnread('c1', 'u1');
    expect(conversationsNow().conversations[0]).toMatchObject({ buyerUnreadCount: 3, sellerUnreadCount: 3 });
    act.setAll([conv('c1')]);
    act.countUnread('c1', 's1');
    expect(conversationsNow().conversations[0]).toMatchObject({ buyerUnreadCount: 2, sellerUnreadCount: 4 });
  });

  it('clears the list on sign-out, keeping an inbox request', () => {
    act.setAll([conv('c1')]);
    act.setActive('c1');
    act.clear();
    expect(conversationsNow()).toEqual({ conversations: [], activeConversationId: 'c1' });
  });

  it('totals the unread messages on the user\'s side (the sidebar badge)', () => {
    const list = [conv('c1'), conv('c2', { buyerId: 'x', sellerUnreadCount: undefined } as Partial<Conversation>)];
    expect(unreadTotal(list, 'u1')).toBe(2);
    expect(unreadTotal(list, 's1')).toBe(3);
  });
});
