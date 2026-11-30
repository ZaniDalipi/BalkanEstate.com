import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { SalesContactCard } from './SalesContactCard';

vi.mock('react-i18next', async () => (await import('../../explorer/__tests__/i18nMock')).default);

describe('SalesContactCard', () => {
  it('puts the phone number first and large, with the person, email and website', () => {
    render(<SalesContactCard contact={{ name: 'Zani', phone: '+389 11 111 111', email: 'sales@aurora.mk' }} phone="+389 11 111 111" website="https://aurora.mk" />);
    expect(screen.getByText('Your contact')).toBeInTheDocument();
    expect(screen.getByText('Zani')).toBeInTheDocument();
    const call = screen.getByRole('link', { name: 'Call +389 11 111 111' });
    expect(call).toHaveAttribute('href', 'tel:+38911111111');
    expect(call).toHaveTextContent('Call now');
    expect(screen.getByRole('link', { name: 'sales@aurora.mk' })).toHaveAttribute('href', 'mailto:sales@aurora.mk');
    expect(screen.getByRole('link', { name: 'aurora.mk' })).toHaveAttribute('href', 'https://aurora.mk/');
  });

  it('calls the number it is given (the builder’s when the residence has none)', () => {
    render(<SalesContactCard contact={{ name: 'Zani' }} phone="+389 2 333 444" />);
    expect(screen.getByRole('link', { name: 'Call +389 2 333 444' })).toHaveAttribute('href', 'tel:+3892333444');
  });

  it('without a name it invites a call; without any way to reach anyone it is left out', () => {
    const { rerender, container } = render(<SalesContactCard contact={{}} phone="+389 11 111 111" />);
    expect(screen.getByText('Call the sales team')).toBeInTheDocument();
    rerender(<SalesContactCard contact={{ name: 'Zani' }} />);
    expect(container).toBeEmptyDOMElement();
  });
});
