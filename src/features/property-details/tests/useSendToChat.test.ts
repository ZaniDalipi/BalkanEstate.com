/**
 * The photo viewer's "send to chat": the requests it sends (start a conversation when the
 * listing has none, upload the annotated image, send it as a message), then the inbox.
 * jsdom has no canvas, so the annotated canvas is a stub whose `toBlob` hands back a blob.
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  state: { currentUser: { id: 'u1' } },
  dispatch: vi.fn(),
  navigate: vi.fn(),
  createConversation: vi.fn(),
  uploadMessageImage: vi.fn(),
  sendMessage: vi.fn(),
}));
vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => ({ state: h.state, dispatch: h.dispatch }) }));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: h.navigate }));
vi.mock('@/src/features/messaging', async (orig) => ({
  ...(await orig<object>()),
  createConversation: h.createConversation,
  uploadChatImage: h.uploadMessageImage,
  sendChatMessage: h.sendMessage,
}));

import { useSendToChat } from '../presentation/components/image-viewer/useSendToChat';
// The conversations moved from AppContext into the messaging store: set and read there.
import { conversationActions, conversationsNow, resetConversations } from '@/src/features/messaging';
import type { Conversation } from '@/src/shared/types';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

const canvas = (blob: Blob | null = new Blob(['x'], { type: 'image/png' })) =>
  ({ toBlob: (cb: (b: Blob | null) => void) => cb(blob) }) as unknown as HTMLCanvasElement;

beforeEach(() => {
  vi.clearAllMocks();
  resetConversations();
  h.createConversation.mockResolvedValue({ id: 'c-new' });
  h.uploadMessageImage.mockResolvedValue('https://cdn/img.png');
  h.sendMessage.mockResolvedValue({ message: {} });
});

describe('useSendToChat', () => {
  it('starts a conversation when the listing has none, uploads, sends and opens the inbox', async () => {
    const onClose = vi.fn();
    const { result } = renderHook(() => useSendToChat('p1', () => canvas(), onClose));
    await act(async () => { await result.current.send(); });
    await waitFor(() => expect(onClose).toHaveBeenCalled());

    expect(h.createConversation).toHaveBeenCalledWith('p1');
    expect(conversationsNow().conversations.map((c) => c.id)).toEqual(['c-new']);
    const [convId, file] = h.uploadMessageImage.mock.calls[0];
    expect(convId).toBe('c-new');
    expect((file as File).name).toBe('annotated-property.png');
    expect((file as File).type).toBe('image/png');
    // Only the text and image are sent (the old client dropped the rest of the draft message).
    expect(h.sendMessage).toHaveBeenCalledWith('c-new', { text: '', imageUrl: 'https://cdn/img.png' });
    expect(conversationsNow().activeConversationId).toBe('c-new');
    expect(h.navigate).toHaveBeenCalledTimes(1);
  });

  it("reuses the listing's conversation", async () => {
    conversationActions.setAll([{ id: 'c-old', property: { id: 'p1' } } as unknown as Conversation]);
    const onClose = vi.fn();
    const { result } = renderHook(() => useSendToChat('p1', () => canvas(), onClose));
    await act(async () => { await result.current.send(); });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(h.createConversation).not.toHaveBeenCalled();
    expect(h.uploadMessageImage.mock.calls[0][0]).toBe('c-old');
  });

  it('shows an error alert and stays open when a request fails', async () => {
    h.uploadMessageImage.mockRejectedValue(new Error('down'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onClose = vi.fn();
    const { result } = renderHook(() => useSendToChat('p1', () => canvas(), onClose));
    await act(async () => { await result.current.send(); });
    await waitFor(() => expect(h.dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'SHOW_ALERT' })));
    expect(result.current.isSending).toBe(false);
    expect(onClose).not.toHaveBeenCalled();
    expect(h.sendMessage).not.toHaveBeenCalled();
  });

  it('sends nothing without a listing', async () => {
    const { result } = renderHook(() => useSendToChat(undefined, () => canvas(), vi.fn()));
    await act(async () => { await result.current.send(); });
    expect(h.createConversation).not.toHaveBeenCalled();
    expect(h.uploadMessageImage).not.toHaveBeenCalled();
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(h.dispatch);
});
