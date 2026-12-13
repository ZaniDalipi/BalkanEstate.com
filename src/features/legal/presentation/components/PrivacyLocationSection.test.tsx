import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import en from '@/src/i18n/locales/en/legal.json';
import PrivacyLocationSection from './PrivacyLocationSection';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (_k: string, d: string) => d }) }));

describe('PrivacyLocationSection', () => {
  it('explains both location sources, the rounding and Google Maps', () => {
    render(<PrivacyLocationSection />);
    expect(screen.getByRole('heading', { name: 'Your Location and Nearby Open Houses and Auctions' })).toBeInTheDocument();
    expect(screen.getByText(/already allowed this site/)).toBeInTheDocument();
    expect(screen.getByText(/IP address: our hosting provider, Cloudflare/)).toBeInTheDocument();
    expect(screen.getByText(/rounded to about 1 km.*not stored/)).toBeInTheDocument();
    expect(screen.getByText(/opens in Google Maps/)).toBeInTheDocument();
  });

  it('keeps the English file in step with the defaults in code', () => {
    render(<PrivacyLocationSection />);
    for (const text of Object.values(en.privacy.location)) expect(screen.getByText(text)).toBeInTheDocument();
  });
});
