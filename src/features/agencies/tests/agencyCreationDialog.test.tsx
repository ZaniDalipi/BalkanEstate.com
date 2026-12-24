/**
 * The creation dialog after its split (P3-B5b): it is a labelled dialog, and
 * Esc does what the close button does (closes, or asks first when something was typed).
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { AgencyCreationModal } from '@/src/features/agencies';

const h = vi.hoisted(() => ({ user: null as null | Record<string, unknown> }));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({
    state: { currentUser: h.user, isAuthenticated: !!h.user, pendingAgencyData: null },
    dispatch: vi.fn(),
    checkAuthStatus: vi.fn(),
  }),
}));
vi.mock('@/src/features/seller', async (orig) => ({ ...(await orig<object>()), MapLocationPicker: () => null }));
vi.mock('@/src/features/payments/PaymentWindow.lazy', () => ({ default: () => null }));

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ products: [] }), {
    status: 200, headers: { 'content-type': 'application/json' },
  })));
});
afterEach(() => {
  vi.unstubAllGlobals();
  h.user = null;
});

const renderDialog = () => {
  const onClose = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><AgencyCreationModal isOpen onClose={onClose} onAgencyCreated={vi.fn()} /></MemoryRouter>
    </QueryClientProvider>,
  );
  return onClose;
};

describe('agency creation dialog (accessibility)', () => {
  it('is a modal dialog named by its title', () => {
    renderDialog();
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(screen.getByRole('dialog', { name: 'agents:agencyCreation.header.create' })).toBe(dialog);
  });

  it('Esc closes an untouched dialog', () => {
    const onClose = renderDialog();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('Esc asks before throwing away what was typed', () => {
    const onClose = renderDialog();
    fireEvent.change(screen.getByPlaceholderText('agents:agencyCreation.placeholders.agencyName'), { target: { value: 'Acme' } });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText('common:ui.agencyCreationModal.discardChanges')).toBeTruthy();
  });
});
