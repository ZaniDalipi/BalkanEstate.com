/**
 * Characterization tests for the inbox (P3-B8c), written against the code before
 * the split: what the conversation view loads and sends, how it reacts to the
 * socket, the list rows (titles, unread badge, read receipt, mark as read), the
 * inbox page's states and selection, and the message box.
 * The network is stubbed at `fetch`; the socket, app context and dialogs are mocked.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { Conversation, Message, Property } from '@/src/shared/types';
import ConversationView from '@/src/features/messaging/presentation/conversation/ConversationView';
import ConversationListItem from '@/src/features/messaging/presentation/list/ConversationListItem';
import InboxPage from '@/src/features/messaging/presentation/pages/InboxPage';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import MessageInput from '@/src/features/messaging/presentation/compose/MessageInput';
// The conversations moved from AppContext into the messaging store (after B8c):
// the tests set and read the store, and spy on its actions, instead of state and dispatch.
import { conversationActions, resetConversations } from '@/src/features/messaging';
import { listingActions, resetLoadedListings } from '@/src/features/properties';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

type Handler<T> = (data: T) => void;
const h = vi.hoisted(() => ({
  state: {} as Record<string, unknown>,
  dispatch: vi.fn(),
  deleteConversation: vi.fn(async () => undefined),
  fetchProperties: vi.fn(),
  confirm: vi.fn(async () => true),
  error: vi.fn(async () => undefined),
  navigate: vi.fn(),
  newTab: false,
  socket: {
    join: vi.fn(), leave: vi.fn(), typing: vi.fn(),
    onMessage: null as null | ((m: unknown) => void),
    onTyping: null as null | ((d: { userId: string; isTyping: boolean }) => void),
    unsubscribed: 0,
  },
}));
// The loaded listings moved from AppContext into the properties feature (after B8):
// loadListings is mocked with the same stub, and the
// loaded homes are set in its store.
vi.mock('@/src/features/properties', async (orig) => ({ ...(await orig<object>()), loadListings: () => h.fetchProperties() }));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: h.state, dispatch: h.dispatch, deleteConversation: h.deleteConversation }),
}));
vi.mock('@/src/infrastructure/realtime/socketService', () => ({
  socketService: {
    joinConversation: h.socket.join,
    leaveConversation: h.socket.leave,
    sendTyping: h.socket.typing,
    onMessage: (_id: string, fn: Handler<unknown>) => { h.socket.onMessage = fn; return () => { h.socket.unsubscribed += 1; }; },
    onTyping: (_id: string, fn: Handler<{ userId: string; isTyping: boolean }>) => { h.socket.onTyping = fn; return () => { h.socket.unsubscribed += 1; }; },
  },
}));
vi.mock('@/src/shared/hooks/useConfirmation', () => ({ useConfirmation: () => ({ confirm: h.confirm }) }));
vi.mock('@/src/shared/hooks/useNotification', () => ({ useNotification: () => ({ error: h.error }) }));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: h.navigate }));
vi.mock('@/src/shared/utils/pwa', async (orig) => ({ ...(await orig<object>()), shouldOpenInNewTab: () => h.newTab }));
vi.mock('@/src/features/property-details', () => ({ PropertyCard: ({ property }: { property: Property }) => <div data-testid="card">{property.id}</div> }));
vi.mock('@/src/shared/components/seo', () => ({ SEO: ({ noindex }: { noindex?: boolean }) => <meta data-testid="seo" data-noindex={String(noindex)} /> }));

type Call = { method: string; path: string; body: unknown };
let calls: Call[] = [];
let sendReply: () => Response;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const backendMessage = (id: string, senderId: string, text: string) => ({ _id: id, senderId, text, createdAt: '2026-01-01T10:00:00Z', isRead: false });
const sent = (method: string, path: string) => calls.filter((c) => c.method === method && c.path === path);

const property = { id: 'p1', title: 'Sea flat', address: 'Rruga 1', city: 'Durrës', country: 'Albania', price: 120000, imageUrl: 'https://x/img.jpg', sellerId: 'u2' } as unknown as Property;
const conv = (over: Partial<Conversation> = {}): Conversation => ({
  id: 'c1', propertyId: 'p1', property, buyerId: 'u1', sellerId: 'u2',
  buyer: { id: 'u1', name: 'Bora Buyer' }, seller: { id: 'u2', name: 'Sali Seller' },
  messages: [], createdAt: Date.now(), isRead: true, buyerUnreadCount: 0, sellerUnreadCount: 0, ...over,
} as unknown as Conversation);
const direct = conv({ id: 'c2', propertyId: undefined, property: undefined, seller: { id: 'u3', name: 'Ana Agent', role: 'agent' } as Conversation['seller'] });

// jsdom has no scrolling; the view scrolls to the newest message.
Element.prototype.scrollIntoView = vi.fn();

beforeEach(() => {
  calls = [];
  // Signed in: the photo upload goes through the HTTP client, which needs a token (harness, after the split).
  tokenService.setAccessToken('test-token');
  h.state = { currentUser: { id: 'u1' }, isAuthenticated: true };
  resetLoadedListings();
  resetConversations();
  vi.restoreAllMocks();
  for (const name of ['addMessage', 'markRead', 'setActive'] as const) vi.spyOn(conversationActions, name);
  [h.dispatch, h.deleteConversation, h.fetchProperties, h.navigate, h.socket.join, h.socket.leave, h.socket.typing].forEach((f) => f.mockClear());
  h.confirm.mockReset().mockResolvedValue(true);
  h.error.mockClear();
  h.newTab = false;
  h.socket.onMessage = null;
  h.socket.onTyping = null;
  h.socket.unsubscribed = 0;
  sendReply = () => json({ message: backendMessage('m9', 'u1', 'Hello there') });
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body instanceof FormData ? 'form' : undefined;
    calls.push({ method, path, body });
    if (path === '/conversations/security-warning') return json({ warning: 'Never send money upfront.' });
    if (path === '/conversations/c1' && method === 'GET') return json({ conversation: { _id: 'c1' }, messages: [backendMessage('m1', 'u2', 'Is it free?'), backendMessage('m2', 'u1', 'Yes it is')] });
    if (path === '/conversations/c2' && method === 'GET') return json({ conversation: { _id: 'c2' }, messages: [] });
    if (path === '/conversations/c1/messages') return sendReply();
    if (path === '/conversations/c1/upload-image') return json({ imageUrl: 'https://x/up.jpg' });
    return json({ success: true });
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  tokenService.clearTokens();
  vi.useRealTimers();
});

const typeAndSend = (text: string) => {
  const box = screen.getByRole('textbox');
  fireEvent.change(box, { target: { value: text } });
  fireEvent.keyDown(box, { key: 'Enter' });
};

describe('conversation view', () => {
  it('loads the messages and the safety notice, and joins the conversation room until it closes', async () => {
    const { unmount } = render(<ConversationView conversation={conv()} />);
    await screen.findByText('Is it free?');
    expect(screen.getByText('Yes it is')).toBeTruthy();
    expect(sent('GET', '/conversations/c1')).toHaveLength(1);
    expect(sent('GET', '/conversations/security-warning')).toHaveLength(1);
    expect(await screen.findByText('Never send money upfront.')).toBeTruthy();
    expect(h.socket.join).toHaveBeenCalledWith('c1');
    unmount();
    expect(h.socket.leave).toHaveBeenCalledWith('c1');
    expect(h.socket.unsubscribed).toBe(2);
  });

  it('shows the property in the header and opens it', async () => {
    render(<ConversationView conversation={conv()} />);
    await screen.findByText('Is it free?');
    expect(screen.getByText('Rruga 1, Durrës')).toBeTruthy();
    fireEvent.click(screen.getByText('inbox.viewProperty'));
    expect(h.navigate).toHaveBeenCalledTimes(1);
    expect(h.navigate.mock.calls[0][1]).toEqual({ state: { property } });
    // On a desktop browser (not the installed app, no touch) it opens a new tab instead.
    h.newTab = true;
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    fireEvent.click(screen.getByText('inbox.viewProperty'));
    expect(open).toHaveBeenCalledWith(expect.stringContaining('/property/'), '_blank', 'noopener,noreferrer');
    expect(h.navigate).toHaveBeenCalledTimes(1);
    open.mockRestore();
  });

  it('shows the other person for a conversation without a property', async () => {
    render(<ConversationView conversation={direct} />);
    await waitFor(() => expect(sent('GET', '/conversations/c2')).toHaveLength(1));
    expect(screen.getByText('Ana Agent')).toBeTruthy();
    expect(screen.queryByText('inbox.viewProperty')).toBeNull();
  });

  it('adds a message from the other person once, and ignores the echo of its own', async () => {
    render(<ConversationView conversation={conv()} />);
    await screen.findByText('Is it free?');
    const incoming = { id: 'm3', senderId: 'u2', text: 'Can I visit?', timestamp: 1, isRead: false } as Message;
    act(() => { h.socket.onMessage!(incoming); });
    act(() => { h.socket.onMessage!(incoming); });
    act(() => { h.socket.onMessage!({ id: 'm4', senderId: { _id: 'u1' }, text: 'Own echo', timestamp: 2, isRead: false }); });
    expect(screen.getAllByText('Can I visit?')).toHaveLength(1);
    expect(screen.queryByText('Own echo')).toBeNull();
    expect(conversationActions.addMessage).toHaveBeenCalledWith('c1', incoming);
  });

  it('shows the other person typing', async () => {
    const { container } = render(<ConversationView conversation={conv()} />);
    await screen.findByText('Is it free?');
    act(() => { h.socket.onTyping!({ userId: 'u2', isTyping: true }); });
    expect(container.querySelectorAll('.animate-bounce')).toHaveLength(3);
    act(() => { h.socket.onTyping!({ userId: 'u2', isTyping: false }); });
    expect(container.querySelectorAll('.animate-bounce')).toHaveLength(0);
    act(() => { h.socket.onTyping!({ userId: 'u1', isTyping: true }); });
    expect(container.querySelectorAll('.animate-bounce')).toHaveLength(0);
  });

  it('sends a message, lists the saved copy and tells the app', async () => {
    render(<ConversationView conversation={conv()} />);
    await screen.findByText('Is it free?');
    typeAndSend('  Hello there  ');
    await screen.findByText('Hello there');
    expect(sent('POST', '/conversations/c1/messages')[0].body).toEqual({ text: 'Hello there' });
    expect(conversationActions.addMessage).toHaveBeenCalledWith('c1', expect.objectContaining({ id: 'm9', senderId: 'u1', text: 'Hello there' }));
    expect(h.socket.typing).toHaveBeenLastCalledWith('c1', false);
  });

  it('warns when the server flags sensitive details', async () => {
    sendReply = () => json({ message: backendMessage('m9', 'u1', 'my iban'), securityWarnings: ['iban'] });
    render(<ConversationView conversation={conv()} />);
    await screen.findByText('Is it free?');
    typeAndSend('my iban');
    expect(await screen.findByText('security.sensitiveInfoDetected')).toBeTruthy();
  });

  it('sends a quick reply as its message text', async () => {
    render(<ConversationView conversation={conv()} />);
    await screen.findByText('Is it free?');
    fireEvent.click(screen.getByText('quickReplies.requestInfo'));
    await waitFor(() => expect(sent('POST', '/conversations/c1/messages')).toHaveLength(1));
    expect(sent('POST', '/conversations/c1/messages')[0].body).toEqual({ text: 'quickReplies.requestInfoMessage' });
  });

  it('keeps the text and shows an error when sending fails', async () => {
    sendReply = () => json({ message: 'down' }, 500);
    render(<ConversationView conversation={conv()} />);
    await screen.findByText('Is it free?');
    typeAndSend('Lost words');
    await waitFor(() => expect(h.error).toHaveBeenCalledTimes(1));
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('Lost words');
  });

  it('uploads an attached photo, then sends its address', async () => {
    const { container } = render(<ConversationView conversation={conv()} />);
    await screen.findByText('Is it free?');
    const file = new File(['png'], 'room.png', { type: 'image/png' });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
    await screen.findByAltText('messages:ui.messageInput.preview');
    fireEvent.submit(container.querySelector('form')!);
    await waitFor(() => expect(sent('POST', '/conversations/c1/messages')).toHaveLength(1));
    expect(sent('POST', '/conversations/c1/upload-image')[0].body).toBe('form');
    expect(sent('POST', '/conversations/c1/messages')[0].body).toEqual({ imageUrl: 'https://x/up.jpg' });
  });

  it('deletes after confirmation and goes back; a cancel keeps it', async () => {
    const onBack = vi.fn();
    render(<ConversationView conversation={conv()} onBack={onBack} />);
    await screen.findByText('Is it free?');
    h.confirm.mockResolvedValueOnce(false);
    fireEvent.click(screen.getByTitle('inbox.deleteConversation'));
    await waitFor(() => expect(h.confirm).toHaveBeenCalledTimes(1));
    expect(sent('DELETE', '/conversations/c1')).toHaveLength(0);
    fireEvent.click(screen.getByTitle('inbox.deleteConversation'));
    await waitFor(() => expect(onBack).toHaveBeenCalledTimes(1));
    expect(sent('DELETE', '/conversations/c1')).toHaveLength(1);
  });
});

describe('conversation row', () => {
  const row = (c: Conversation, onSelect = vi.fn()) => { render(<ConversationListItem conversation={c} isSelected={false} onSelect={onSelect} />); return onSelect; };

  it('names the property and where it is, with my unread count', () => {
    row(conv({ buyerUnreadCount: 3 }));
    expect(screen.getByText('Sea flat')).toBeTruthy();
    expect(screen.getByText('Rruga 1, Durrës, Albania')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
  });

  it('caps the badge at 99+', () => {
    row(conv({ buyerUnreadCount: 150 }));
    expect(screen.getByText('99+')).toBeTruthy();
  });

  it('marks it read on the server and in the app when opened with unread messages', async () => {
    const onSelect = row(conv({ buyerUnreadCount: 2 }));
    fireEvent.click(screen.getByRole('button'));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(conversationActions.markRead).toHaveBeenCalledWith('c1', 'u1');
    await waitFor(() => expect(sent('PATCH', '/conversations/c1/read')).toHaveLength(1));
  });

  it('sends nothing when there is nothing unread', () => {
    row(conv());
    fireEvent.click(screen.getByRole('button'));
    expect(conversationActions.markRead).not.toHaveBeenCalled();
    expect(calls).toEqual([]);
  });

  it('previews my last message with a read receipt', () => {
    const { container } = render(<ConversationListItem conversation={conv({ lastMessage: { id: 'l', senderId: 'u1', text: 'See you', timestamp: Date.now(), isRead: true } as Message })} isSelected={false} onSelect={vi.fn()} />);
    expect(screen.getByText('See you')).toBeTruthy();
    expect(container.querySelector('svg.text-blue-500')).toBeTruthy();
  });

  it('previews their message with their name and the time', () => {
    row(conv({ lastMessage: { id: 'l', senderId: 'u2', text: 'Still free', timestamp: Date.now() - 5 * 60_000, isRead: false } as Message }));
    expect(screen.getByText('Sali Seller:', { exact: false })).toBeTruthy();
    expect(screen.getByText('5m')).toBeTruthy();
  });

  it('names the agent for a conversation without a property', () => {
    row(direct);
    expect(screen.getByText('Ana Agent')).toBeTruthy();
    expect(screen.getByText('messages:inbox.directAgentConversation')).toBeTruthy();
  });
});

describe('inbox page', () => {
  const setWidth = (w: number) => { Object.defineProperty(window, 'innerWidth', { value: w, configurable: true, writable: true }); };
  beforeEach(() => setWidth(1280));

  it('asks a visitor to sign in', () => {
    h.state = { ...h.state, isAuthenticated: false };
    render(<InboxPage />);
    fireEvent.click(screen.getByText('nav:loginRegister'));
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true } });
  });

  it('with no conversations loads homes and features three', () => {
    const first = render(<InboxPage />);
    expect(h.fetchProperties).toHaveBeenCalledTimes(1);
    expect(screen.getByText('messages:inbox.emptyInbox')).toBeTruthy();
    // The store updates every reader, so the first render goes before the second.
    first.unmount();
    ['d', 'c', 'b', 'a'].forEach((id) => listingActions.add({ ...property, id }));
    render(<InboxPage />);
    expect(screen.getAllByTestId('card').map((c) => c.textContent)).toEqual(['a', 'b', 'c']);
  });

  it('waits while a new conversation is created', () => {
    conversationActions.setActive('c9');
    render(<InboxPage />);
    expect(screen.getByText('messages:inbox.creatingConversation')).toBeTruthy();
  });

  it('opens the first conversation on a desktop, privately', async () => {
    conversationActions.setAll([conv(), direct]);
    render(<InboxPage />);
    await screen.findByText('Is it free?');
    expect(screen.getByTestId('seo').getAttribute('data-noindex')).toBe('true');
  });

  it('opens the conversation the app asks for, then clears the request', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    conversationActions.setAll([conv(), direct]);
    conversationActions.setActive('c2');
    render(<InboxPage />);
    await waitFor(() => expect(sent('GET', '/conversations/c2')).toHaveLength(1));
    expect(sent('GET', '/conversations/c1')).toHaveLength(0);
    act(() => { vi.advanceTimersByTime(150); });
    expect(conversationActions.setActive).toHaveBeenLastCalledWith(null);
  });

  it('on a phone shows the list first, then the conversation with a way back', async () => {
    setWidth(500);
    conversationActions.setAll([conv()]);
    const { container } = render(<InboxPage />);
    expect(calls).toEqual([]);
    fireEvent.click(screen.getByText('Sea flat'));
    await screen.findByText('Is it free?');
    expect(container.querySelector('main > div')!.className).toContain('hidden');
    fireEvent.click(container.querySelector('button.md\\:hidden')!);
    await waitFor(() => expect(container.querySelector('main > div')!.className).not.toContain('hidden'));
  });
});

describe('message box', () => {
  it('sends trimmed text on Enter but not on Shift+Enter or when empty', async () => {
    const onSend = vi.fn(async () => undefined);
    render(<MessageInput onSendMessage={onSend} />);
    const box = screen.getByRole('textbox');
    fireEvent.keyDown(box, { key: 'Enter' });
    fireEvent.change(box, { target: { value: ' hi ' } });
    fireEvent.keyDown(box, { key: 'Enter', shiftKey: true });
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.keyDown(box, { key: 'Enter' });
    await waitFor(() => expect(onSend).toHaveBeenCalledWith('hi', undefined));
    await waitFor(() => expect((box as HTMLTextAreaElement).value).toBe(''));
  });

  it('says typing, then stops saying it after two quiet seconds', () => {
    vi.useFakeTimers();
    const onTyping = vi.fn();
    render(<MessageInput onSendMessage={vi.fn(async () => undefined)} onTyping={onTyping} />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'h' } });
    expect(onTyping).toHaveBeenLastCalledWith(true);
    act(() => { vi.advanceTimersByTime(1999); });
    expect(onTyping).toHaveBeenLastCalledWith(true);
    act(() => { vi.advanceTimersByTime(1); });
    expect(onTyping).toHaveBeenLastCalledWith(false);
  });

  it('is disabled while the conversation loads', () => {
    render(<MessageInput onSendMessage={vi.fn(async () => undefined)} disabled />);
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).disabled).toBe(true);
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(h.dispatch);
});
