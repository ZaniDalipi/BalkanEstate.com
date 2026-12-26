import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Conversation, Property } from '@/types';
import { registerRouter } from '@/src/app/router/navigation';
import ConversationHeader from '@/src/features/messaging/components/ConversationHeader';
import { useOpenChat } from '@/src/features/messaging/hooks/useOpenChat';

const { app } = vi.hoisted(() => ({ app: { state: { conversations: [] as { id: string }[], activeConversationId: null as string | null }, dispatch: vi.fn() } }));
vi.mock('@/context/AppContext', () => ({ useAppContext: () => app }));
vi.mock('react-i18next', async (original) => ({ ...(await original<object>()), useTranslation: () => ({ t: (key: string, fallback?: string) => fallback ?? key }) }));

const home = { id: 'p1', title: 'Test flat', address: 'Street 1', city: 'Tirana', price: 0, isNegotiable: true } as Property;
const chat = (id: string) => ({ id }) as Conversation;
const Inbox = ({ phone = false }: { phone?: boolean }) => {
  const { openId, open, close } = useOpenChat(phone);
  return (
    <>
      <p>open: {openId ?? 'none'}</p>
      <button onClick={() => open('b')}>chat b</button>
      {openId && <ConversationHeader conversation={chat(openId)} property={home} onBack={close} onDelete={vi.fn()} />}
    </>
  );
};
const start = (at: string, phone = false) => {
  const router = createMemoryRouter([{ path: '/en/inbox', element: <Inbox phone={phone} /> }, { path: '/en/property/:id', element: <h1>The listing</h1> }], { initialEntries: [at] });
  registerRouter(router as never);
  render(<RouterProvider router={router} />);
  return router;
};

describe('from a chat to its listing and back', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/en/inbox');
    app.state = { conversations: [chat('a'), chat('b')], activeConversationId: null };
    app.dispatch.mockReset();
  });

  it('opens the listing, and Back shows the same conversation', async () => {
    const router = start('/en/inbox');
    expect(await screen.findByText('open: a')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'chat b' }));
    expect(await screen.findByText('open: b')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: 'View Property: Test flat' });
    expect(link).toHaveAttribute('href', '/en/property/p1');
    expect(link).toHaveTextContent('By Negotiation');
    fireEvent.click(link);
    expect(await screen.findByText('The listing')).toBeInTheDocument();
    await act(() => router.navigate(-1));
    expect(await screen.findByText('open: b')).toBeInTheDocument();
  });

  it('starts with the list on a phone, and the arrow of the chat leads back to it', async () => {
    start('/en/inbox', true);
    expect(await screen.findByText('open: none')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'chat b' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Back' }));
    expect(await screen.findByText('open: none')).toBeInTheDocument();
  });

  it('opens the conversation another page asked for, and ignores one that is not ours', async () => {
    app.state = { ...app.state, activeConversationId: 'b' };
    start('/en/inbox?chat=somebody-elses', true);
    expect(await screen.findByText('open: b')).toBeInTheDocument();
    expect(app.dispatch).toHaveBeenCalledWith({ type: 'SET_ACTIVE_CONVERSATION', payload: null });
  });
});
