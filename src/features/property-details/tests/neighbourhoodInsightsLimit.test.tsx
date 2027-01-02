/**
 * A visitor who runs into an AI limit is told so in their own language, with
 * their monthly numbers only when the server sent some.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { apiRequest } from '@/src/infrastructure/api';
import { NeighborhoodInsights } from '../presentation/components/listing/NeighborhoodInsights';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, options?: unknown) => (options && typeof options === 'object' ? `${key} ${JSON.stringify(options)}` : key),
        i18n: { language: 'sq' },
    }),
    initReactI18next: { type: '3rdParty', init: () => {} },
}));
vi.mock('@/src/infrastructure/api', () => ({ apiRequest: vi.fn() }));
vi.mock('@/src/app/providers/AppContext', () => ({
    useAppContext: () => ({ state: { isAuthenticated: true, currentUser: { id: 'u1', isSubscribed: false } }, dispatch: vi.fn() }),
}));

const askAndGet429 = async (details: object) => {
    vi.mocked(apiRequest).mockRejectedValue(Object.assign(new Error('English server text'), { statusCode: 429, details }));
    render(<NeighborhoodInsights lat={41.33} lng={19.82} address="Rruga 1" city="Tirana" country="Albania" />);
    fireEvent.click(screen.getByRole('button', { name: /generateInsights/ }));
    await screen.findByText('neighborhood.limitReached');
    expect(screen.queryByText(/English server text/)).toBeNull();
};

describe('neighbourhood insights at a limit', () => {
    beforeEach(() => { vi.mocked(apiRequest).mockReset(); });

    it('shows what was used of the monthly limit', async () => {
        await askAndGet429({ used: 3, limit: 3 });
        expect(screen.getByText('neighborhood.usageInfo {"used":3,"limit":3}')).toBeTruthy();
    });

    it('shows no numbers when there are none', async () => {
        await askAndGet429({ code: 'AI_ACCOUNT_LIMIT' });
        expect(screen.queryByText(/usageInfo/)).toBeNull();
    });
});
