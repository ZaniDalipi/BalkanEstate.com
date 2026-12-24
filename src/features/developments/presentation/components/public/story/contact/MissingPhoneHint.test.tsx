import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Development } from '../../../../../domain/types';
import { MissingPhoneHint } from './MissingPhoneHint';

vi.mock('react-i18next', async () => (await import('../../explorer/__tests__/i18nMock')).default);
const h = vi.hoisted(() => ({ user: null as null | { id: string }, navigate: vi.fn() }));
vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => ({ state: { currentUser: h.user } }) }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: (to: string) => h.navigate(to) }));

const dev = { id: 'd1', ownerId: 'u1', builder: { name: 'Balkan Build' } } as Development;

beforeEach(() => {
  h.user = null;
  h.navigate = vi.fn();
});

describe('MissingPhoneHint', () => {
  it('tells the owner why there is no Call button and takes them to add a number', () => {
    h.user = { id: 'u1' };
    render(<MissingPhoneHint development={dev} />);
    expect(screen.getByText(/buyers have no number to call/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add a sales phone' }));
    expect(h.navigate).toHaveBeenCalledWith(expect.stringMatching(/\/dashboard\/developments\/d1\?tab=settings$/));
  });

  it('is never shown to buyers', () => {
    h.user = { id: 'someone' };
    const { container } = render(<MissingPhoneHint development={dev} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('is gone once the builder has a number', () => {
    h.user = { id: 'u1' };
    const { container } = render(<MissingPhoneHint development={{ ...dev, builder: { name: 'B', phone: '+389 2 333 444' } }} />);
    expect(container).toBeEmptyDOMElement();
  });
});
