import React from 'react';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Conversation, Message } from '@/types';
import { messageFromServer } from '@/src/features/conversations/api/messageFromServer';
import { withNewMessage } from '@/src/features/messaging/utils/inbox';
import { addArrived, isPending, pendingMessage, settle, withServerThread } from '@/src/features/messaging/utils/thread';
import { useConversationMessages } from '@/src/features/messaging/hooks/useConversationMessages';
import MessageInput from '@/src/features/messaging/components/MessageInput';

const { dispatch, api, live } = vi.hoisted(() => ({
  dispatch: vi.fn(),
  api: { getConversation: vi.fn(), markConversationAsRead: vi.fn(), sendMessage: vi.fn(), uploadMessageImage: vi.fn() },
  live: { message: (_: unknown) => undefined as void, connected: () => undefined as void },
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/context/AppContext', () => ({ useAppContext: () => ({ state: { currentUser: { id: 'me' } }, dispatch }) }));
vi.mock('@/src/features/conversations/api', () => api);
vi.mock('@/services/socketService', () => ({
  socketService: {
    joinConversation: vi.fn(), leaveConversation: vi.fn(),
    onMessage: (_: string, handler: typeof live.message) => { live.message = handler; return () => undefined; },
    onConnected: (handler: typeof live.connected) => { live.connected = handler; return () => undefined; },
  },
}));

const message = (id: string, senderId = 'other', text = id): Message => ({ id, senderId, text, timestamp: 1, isRead: false });
const chat = (id: string, messages: Message[] = []) => ({ id, messages }) as unknown as Conversation;

describe('a chat thread', () => {
  it('reads a live message, whose sender arrives as a whole person', () => {
    expect(messageFromServer({ _id: 'm1', senderId: { _id: 'u1' }, text: 'Hi', createdAt: '2026-01-01T00:00:00Z' }))
      .toMatchObject({ id: 'm1', senderId: 'u1', text: 'Hi', timestamp: Date.UTC(2026, 0, 1) });
  });

  it('adds every arriving message once', () => {
    const thread = addArrived(addArrived([message('1')], message('2')), message('3'));
    expect(addArrived(thread, message('3')).map((m) => m.id)).toEqual(['1', '2', '3']);
  });

  it('confirms, refuses and keeps pending messages', () => {
    const pending = pendingMessage('me', 'Hello');
    expect(isPending(pending)).toBe(true);
    expect(settle([message('1'), pending], pending.id, message('2')).map((m) => m.id)).toEqual(['1', '2']);
    expect(settle([message('2'), pending], pending.id, message('2')).map((m) => m.id)).toEqual(['2']);
    expect(settle([message('1'), pending], pending.id).map((m) => m.id)).toEqual(['1']);
    expect(withServerThread([message('old'), pending], [message('1')])).toEqual([message('1'), pending]);
  });

  it('moves its conversation to the top of the inbox', () => {
    const inbox = withNewMessage([chat('a'), chat('b')], 'b', message('1'));
    expect(inbox.map((c) => c.id)).toEqual(['b', 'a']);
    expect(inbox[0].lastMessage?.id).toBe('1');
    expect(withNewMessage(inbox, 'b', message('1'))).toBe(inbox);
    expect(withNewMessage(inbox, 'unknown', message('2'))).toBe(inbox);
  });
});

describe('the open conversation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getConversation.mockResolvedValue({ messages: [message('1')] });
    api.markConversationAsRead.mockResolvedValue(undefined);
  });
  const open = async () => {
    const hook = renderHook(() => useConversationMessages('c1'));
    await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
    return hook.result;
  };
  const texts = (result: { current: ReturnType<typeof useConversationMessages> }) => result.current.messages.map((m) => m.text);

  it('shows several live messages in a row and marks them read', async () => {
    const result = await open();
    act(() => { live.message(message('2')); live.message(message('3')); });
    expect(texts(result)).toEqual(['1', '2', '3']);
    expect(api.markConversationAsRead).toHaveBeenCalledWith('c1');
  });

  it('fetches what it missed when the connection is back', async () => {
    const result = await open();
    api.getConversation.mockResolvedValue({ messages: [message('1'), message('missed')] });
    act(() => live.connected());
    await waitFor(() => expect(texts(result)).toEqual(['1', 'missed']));
  });

  it('shows my message at once and confirms it in the order written', async () => {
    const result = await open();
    let answer: (value: unknown) => void = () => undefined;
    api.sendMessage.mockReturnValueOnce(new Promise((done) => { answer = done; })).mockResolvedValueOnce({ message: message('b', 'me', 'second') });
    let first: Promise<unknown>; let second: Promise<unknown>;
    act(() => { first = result.current.send('first'); second = result.current.send('second'); });
    expect(texts(result)).toEqual(['1', 'first', 'second']);
    await waitFor(() => expect(api.sendMessage).toHaveBeenCalledTimes(1));
    await act(async () => { answer({ message: message('a', 'me', 'first') }); await first; await second; });
    expect(result.current.messages.map((m) => m.id)).toEqual(['1', 'a', 'b']);
  });

  it('takes a message off again when it could not be sent, and says why', async () => {
    const result = await open();
    api.sendMessage.mockRejectedValueOnce(new Error('offline'));
    let answer: unknown;
    await act(async () => { answer = await result.current.send('lost'); });
    expect(answer).toEqual({ ok: false, reason: 'message' });
    expect(texts(result)).toEqual(['1']);
  });
});

describe('the message field', () => {
  const write = (text: string) => {
    fireEvent.change(screen.getByRole('textbox'), { target: { value: text } });
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
  };

  it('is free for the next message right away', () => {
    const onSend = vi.fn(() => new Promise<boolean>(() => undefined));
    render(<MessageInput onSendMessage={onSend} />);
    write('one');
    write('two');
    expect(onSend.mock.calls.map((call) => (call as unknown[])[0])).toEqual(['one', 'two']);
    expect(screen.getByRole('textbox')).toHaveValue('');
  });

  it('gets the text back when it was not sent', async () => {
    render(<MessageInput onSendMessage={async () => false} />);
    write('keep me');
    await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue('keep me'));
  });
});
