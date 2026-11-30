import { beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Development } from '../../../../types';
import { ResidenceContactBar } from './ResidenceContactBar';

vi.mock('react-i18next', async () => (await import('../../explorer/__tests__/i18nMock')).default);
const h = vi.hoisted(() => ({ visible: true, scroll: vi.fn() }));
vi.mock('./useContactBarVisible', () => ({ useContactBarVisible: () => h.visible }));
vi.mock('../../hero/useResidenceSections', () => ({ scrollToSection: (id: string) => h.scroll(id) }));

const dev = { id: 'd', name: 'Vardar Gardens', slug: 'vardar', contact: { phone: '+389 70 123 456' } } as Development;

beforeEach(() => {
  h.visible = true;
  h.scroll = vi.fn();
});

describe('ResidenceContactBar', () => {
  it('shows the sales number to call and takes the reader to the contact form', () => {
    render(<ResidenceContactBar development={dev} />);
    const bar = screen.getByRole('complementary', { name: 'Contact the sales team' });
    expect(bar).toHaveTextContent('Vardar Gardens');
    expect(bar).toHaveTextContent('+389 70 123 456');
    expect(screen.getByRole('link', { name: 'Call +389 70 123 456' })).toHaveAttribute('href', 'tel:+38970123456');
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }));
    expect(h.scroll).toHaveBeenCalledWith('contact');
  });

  it('without a phone or inquiries, shows the starting price and leads to the apartments', () => {
    render(<ResidenceContactBar development={{ ...dev, contact: undefined, allowUnitInquiries: false }} priceFrom={56100} />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByRole('complementary')).toHaveTextContent('From 56.100 €');
    fireEvent.click(screen.getByRole('button', { name: 'View apartments' }));
    expect(h.scroll).toHaveBeenCalledWith('units');
  });

  it('stays out of the way until the reader scrolls past the top', () => {
    h.visible = false;
    render(<ResidenceContactBar development={dev} />);
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });
});
