import React from 'react';
import { useTranslation } from 'react-i18next';

/** The section's eyebrow, heading and subtitle; shared by the live section and its loading stand-in. */
export const ExplorerHeader: React.FC = () => {
  const { t } = useTranslation('home');
  return (
    <header className="mx-auto max-w-3xl text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--bx-accent-ink)]">{t('explorer.eyebrow', 'Explore the Balkans')}</p>
      <h2 id="balkan-explorer-title" className="mt-2 text-3xl font-bold tracking-tight text-[var(--bx-ink)] sm:text-4xl">
        {t('explorer.title', 'Your next home is closer than you think.')}
      </h2>
      <p className="mt-3 text-base text-[var(--bx-ink-soft)] sm:text-lg">
        {t('explorer.subtitle', 'Explore properties across 10 Balkan countries. Select a destination and discover your next opportunity.')}
      </p>
    </header>
  );
};
