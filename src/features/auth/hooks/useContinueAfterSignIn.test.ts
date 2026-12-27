import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { backStorage } from '@/src/tests/backStorage';

const ctx = vi.hoisted(() => ({ state: { isAuthModalOpen: false }, dispatch: vi.fn() }));
vi.mock('@/context/AppContext', () => ({ useAppContext: () => ctx }));

import { useSecondStepStore } from '../two-step/pendingSecondStep';
import { useContinueAfterSignIn } from './useContinueAfterSignIn';

let store: Map<string, string>;
beforeEach(() => {
  store = backStorage('sessionStorage');
  ctx.state.isAuthModalOpen = false;
  ctx.dispatch.mockReset();
  useSecondStepStore.getState().close();
});

const setup = (onContinue: (data: unknown) => void, isAuthed = false) =>
  renderHook((p: { isAuthed: boolean }) => useContinueAfterSignIn({ kind: 'reimagine-photo', key: 'p4.jpg', isAuthed: p.isAuthed, onContinue }), {
    initialProps: { isAuthed },
  });

describe('useContinueAfterSignIn', () => {
  it('opens the login, then goes on once with what it was handed', () => {
    const go = vi.fn();
    const { result, rerender } = setup(go);
    act(() => result.current({ note: 1 }));
    expect(ctx.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
    expect(go).not.toHaveBeenCalled();
    rerender({ isAuthed: true });
    rerender({ isAuthed: true });
    expect(go).toHaveBeenCalledTimes(1);
    expect(go).toHaveBeenCalledWith({ note: 1 });
  });

  it('drops where an earlier, given-up sign-in was going, so this one comes back here', () => {
    const { result } = setup(vi.fn());
    act(() => result.current());
    expect(ctx.dispatch).toHaveBeenCalledWith({ type: 'SET_PENDING_REDIRECT', payload: null });
    expect(ctx.dispatch).toHaveBeenCalledWith({ type: 'SET_PENDING_SUBSCRIPTION', payload: null });
  });

  it('goes on after a full page load too (Google/Apple)', () => {
    const { result, unmount } = setup(vi.fn());
    act(() => result.current());
    unmount();
    const go = vi.fn();
    setup(go, true);
    expect(go).toHaveBeenCalledTimes(1);
  });

  it('keeps the action while an admin still enters the second step, and drops it when they give up', () => {
    const { result, rerender } = setup(vi.fn());
    act(() => result.current());
    ctx.state.isAuthModalOpen = true;
    rerender({ isAuthed: false });
    act(() => {
      useSecondStepStore.getState().open({ mode: 'code', ticket: 't' });
      ctx.state.isAuthModalOpen = false;
    });
    rerender({ isAuthed: false });
    expect(store.has('be:authIntent')).toBe(true);
    act(() => useSecondStepStore.getState().close());
    expect(store.has('be:authIntent')).toBe(false);
  });
});
