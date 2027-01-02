import React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import CouponOwnerLine from './CouponOwnerLine';

vi.unmock('react-i18next');

describe('who a coupon was made for', () => {
  beforeAll(async () => { await import('@/src/i18n'); });

  it('names the agency with its owner, and the agent with the email', () => {
    const { rerender, container } = render(<CouponOwnerLine owner={{ kind: 'agency', name: 'Adria Homes', person: 'Ana Petrova' }} />);
    expect(container).toHaveTextContent('Adria Homes · AgencyAna Petrova');
    rerender(<CouponOwnerLine owner={{ kind: 'agent', name: 'Ivo', email: 'ivo@try.test' }} />);
    expect(container).toHaveTextContent('Ivo · Agentivo@try.test');
  });

  it('says so when the account is gone', () => {
    render(<CouponOwnerLine owner={{ kind: 'gone' }} />);
    expect(screen.getByText('The account was deleted')).toBeInTheDocument();
  });
});
