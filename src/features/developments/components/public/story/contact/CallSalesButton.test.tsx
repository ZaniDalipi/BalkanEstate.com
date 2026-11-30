import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { CallSalesButton } from './CallSalesButton';

vi.mock('react-i18next', async () => (await import('../../explorer/__tests__/i18nMock')).default);

describe('CallSalesButton', () => {
  it('shows the number and opens the dialer', () => {
    render(<CallSalesButton phone="+389 11 111 111" variant="glass-light" />);
    const link = screen.getByRole('link', { name: 'Call +389 11 111 111' });
    expect(link).toHaveTextContent('+389 11 111 111');
    expect(link).toHaveAttribute('href', 'tel:+38911111111');
  });

  it('is left out without a number that can be dialled', () => {
    const { container, rerender } = render(<CallSalesButton variant="glass-light" />);
    expect(container).toBeEmptyDOMElement();
    rerender(<CallSalesButton phone="ask us" variant="glass-light" />);
    expect(container).toBeEmptyDOMElement();
  });
});
