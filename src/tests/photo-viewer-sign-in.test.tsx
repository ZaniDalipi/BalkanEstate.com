import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { backStorage } from './backStorage';

/**
 * Signed out in the full-screen photo viewer: "Reimagine" and "Send" ask to log
 * in over the photo, and once logged in the user goes on where they were.
 */
const app = vi.hoisted(() => ({ state: { isAuthenticated: false, isAuthModalOpen: false, currentUser: null, conversations: [] }, dispatch: vi.fn() }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, fallback?: string) => (typeof fallback === 'string' ? fallback : key) }),
}));
vi.mock('@/context/AppContext', () => ({ useAppContext: () => app }));
vi.mock('../../services/apiService', () => ({ createConversation: vi.fn() }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: vi.fn() }));
vi.mock('../features/room-styler/components/RoomStylerModal', () => ({
  default: ({ imageUrl }: { imageUrl: string }) => <div data-testid="styler">{imageUrl}</div>,
}));

import ImageViewerModal from '../features/property-details/components/ImageViewerModal';
import { useReopenPhoto } from '../features/property-details/hooks/useReopenPhoto';

const PHOTOS = ['a', 'b', 'c'].map((name) => `https://media.test/users/u/listings/l/photos/${name}/original.jpg`);
const LOGIN = { type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } };
const onClose = vi.fn();

/** A new `images` array every render, as pages that build it inline do. */
const Page: React.FC<{ login?: boolean; start?: number }> = ({ login, start = 1 }) => (
  <>
    <ImageViewerModal images={PHOTOS.map((url) => ({ url, tag: 'other' }))} startIndex={start} onClose={onClose} propertyId="l" />
    {login && <div role="dialog" aria-label="Log In" style={{ position: 'fixed', zIndex: 8000 }}><input aria-label="Email" /></div>}
  </>
);
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const send = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Send annotated image to chat' });
const draw = () => {
  press('Toggle annotation mode');
  const canvas = document.querySelector('canvas') as HTMLCanvasElement;
  fireEvent.mouseDown(canvas, { clientX: 5, clientY: 5 });
  fireEvent.mouseMove(canvas, { clientX: 50, clientY: 50 });
  fireEvent.mouseUp(canvas);
};

let stored: Map<string, string>;
beforeEach(() => {
  stored = backStorage('sessionStorage');
  Object.assign(app.state, { isAuthenticated: false, isAuthModalOpen: false });
  app.dispatch.mockReset();
  onClose.mockReset();
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ({ clearRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn() })) as never;
});

describe('Reimagine while signed out', () => {
  it('asks to log in, then opens the styler on the same photo', async () => {
    const { rerender } = render(<Page />);
    press('Reimagine this room');
    expect(app.dispatch).toHaveBeenCalledWith(LOGIN);
    expect(screen.queryByTestId('styler')).toBeNull();

    app.state.isAuthenticated = true;
    rerender(<Page />);
    expect((await screen.findByTestId('styler')).textContent).toBe(PHOTOS[1]);
  });

  it('stays on the photo when the login is closed, and a later login opens nothing', () => {
    const { rerender } = render(<Page />);
    press('Reimagine this room');
    app.state.isAuthModalOpen = true;
    rerender(<Page login />);
    app.state.isAuthModalOpen = false;
    rerender(<Page />);
    expect(screen.getByRole('status').textContent).toBe('2 / 3');
    expect(onClose).not.toHaveBeenCalled();

    app.state.isAuthenticated = true;
    rerender(<Page />);
    expect(screen.queryByTestId('styler')).toBeNull();
  });

  it('leaves the photo alone while the user types in the login over it', () => {
    render(<Page login />);
    const email = screen.getByRole('textbox', { name: 'Email' });
    for (const key of ['ArrowRight', 'ArrowLeft', '+', '-', 'Escape']) fireEvent.keyDown(email, { key });
    expect(screen.getByRole('status').textContent).toBe('2 / 3');
    expect(screen.getByRole('button', { name: 'Reset zoom' }).textContent).toBe('100%');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('still listens to the keys when nothing is over it but the cookie banner', () => {
    render(<><Page /><div role="dialog" data-layer="none" aria-label="Cookie consent" style={{ position: 'fixed', zIndex: 99998 }} /></>);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByRole('status').textContent).toBe('3 / 3');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('Sending a drawing while signed out', () => {
  it('asks to log in and keeps the drawing, ready to send', () => {
    const { rerender } = render(<Page />);
    draw();
    fireEvent.click(send());
    expect(app.dispatch).toHaveBeenCalledWith(LOGIN);
    app.state.isAuthenticated = true;
    rerender(<Page />);
    expect(send().disabled).toBe(false);
  });

  it('brings the drawing back after Google/Apple, which reload the page', () => {
    const { unmount } = render(<Page />);
    draw();
    fireEvent.click(send());
    unmount();
    app.state.isAuthenticated = true;
    render(<Page />);
    expect(send().disabled).toBe(false);
  });
});

describe('A page whose viewer is not in the URL', () => {
  const Residence: React.FC<{ onReopen: (index: number) => void }> = ({ onReopen }) => { useReopenPhoto(PHOTOS, onReopen); return null; };
  const intent = () => stored.set('be:authIntent', JSON.stringify({ value: { kind: 'reimagine-photo', key: PHOTOS[2] }, at: Date.now() }));

  it('opens the photo again when it comes back signed in', () => {
    intent();
    app.state.isAuthenticated = true;
    const onReopen = vi.fn();
    render(<Residence onReopen={onReopen} />);
    expect(onReopen).toHaveBeenCalledWith(2);
  });

  it('opens nothing for a login over the page, where the viewer is still open', () => {
    intent();
    const onReopen = vi.fn();
    const { rerender } = render(<Residence onReopen={onReopen} />);
    app.state.isAuthenticated = true;
    act(() => rerender(<Residence onReopen={onReopen} />));
    expect(onReopen).not.toHaveBeenCalled();
  });
});
