/**
 * When the AI can't fill in a listing from its photos (switched off, or its
 * monthly budget is spent), the seller is told in their own language that it is
 * unavailable and can go on by hand, with the photos still there.
 */

import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { generateDescriptionFromImages } from '@/services/geminiService';
import { useListingForm } from '@/src/features/seller/components/useListingForm';

const showWarning = vi.hoisted(() => vi.fn());

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
    initReactI18next: { type: '3rdParty', init: () => {} },
}));
vi.mock('@/services/geminiService', () => ({
    generateDescriptionFromImages: vi.fn(),
    calculatePropertyDistances: vi.fn(),
}));
vi.mock('browser-image-compression', () => ({ default: vi.fn() }));
vi.mock('@/services/apiService', () => ({}));
vi.mock('@/context/AppContext', () => ({
    useAppContext: () => ({
        state: { currentUser: { id: 'user-1', role: 'private_seller', subscription: {} }, properties: [] },
        dispatch: vi.fn(),
        updateUser: vi.fn(),
        createListing: vi.fn(),
        updateListing: vi.fn(),
    }),
}));
vi.mock('@/context/AlertContext', () => ({
    useAlert: () => ({ showWarning, showError: vi.fn(), showSuccess: vi.fn(), showInfo: vi.fn(), closeAlert: vi.fn() }),
}));

const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

const generateAndFail = async (statusCode: number, details = {}) => {
    vi.mocked(generateDescriptionFromImages).mockRejectedValue(Object.assign(new Error('Server text'), { statusCode, details }));
    const { result } = renderHook(() => useListingForm(null, null), { wrapper });
    await waitFor(() => expect(result.current.restoredDraft).toBeNull());
    act(() => result.current.setImages([{ file: new File(['x'], 'a.jpg', { type: 'image/jpeg' }), previewUrl: 'blob:a' }]));
    await act(() => result.current.handleGenerate());
    expect(result.current.isGenerating).toBe(false);
    expect(result.current.images).toHaveLength(1);
};

describe('AI listing creator failures', () => {
    beforeEach(() => {
        showWarning.mockClear();
    });

    it('says the AI is unavailable, without the English server text, on a 503', async () => {
        await generateAndFail(503);
        expect(showWarning).toHaveBeenCalledWith('newListing:errors.aiTemporarilyUnavailable', 'newListing:errors.continueManualEntry');
    });

    it('says how many AI photos are left when the monthly limit is reached, and offers to ask for more', async () => {
        await generateAndFail(429, { limit: 90, remaining: 4 });
        expect(showWarning).toHaveBeenCalledWith('newListing:errors.aiLimitReached', 'newListing:errors.aiPhotosLeft newListing:errors.continueManualEntry',
            [expect.objectContaining({ label: 'usage:requestMore' }), expect.objectContaining({ label: 'common:close' })]);
    });

    it('gives no number when the 429 has none', async () => {
        await generateAndFail(429);
        expect(showWarning).toHaveBeenCalledWith('newListing:errors.aiLimitReached', 'newListing:errors.continueManualEntry', undefined);
    });

    it('still gives the reason for other failures', async () => {
        await generateAndFail(500);
        expect(showWarning).toHaveBeenCalledWith('newListing:errors.aiGenerationFailed', 'Server text. newListing:errors.continueManualEntry');
    });
});
