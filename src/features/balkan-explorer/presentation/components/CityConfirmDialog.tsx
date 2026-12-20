import React, { useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useEscapeLayer } from '@/src/features/developments/components/public/explorer/useEscapeLayer';
import type { ExplorerDeal } from '../../domain/explorerTypes';
import { useCityPrice } from '../hooks/useCityPrice';
import { CityPriceLine } from './CityPriceLine';

interface Props {
  city: string;
  country: string;
  countryCode: string;
  deal: ExplorerDeal;
  listings: number;
  reduceMotion: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Asks before a clicked city on the map takes the visitor to the search page, with its typical price when known. */
export const CityConfirmDialog: React.FC<Props> = ({ city, country, countryCode, deal, listings, reduceMotion, onConfirm, onCancel }) => {
  const { t } = useTranslation('home');
  const ref = useRef<HTMLDivElement>(null);
  // Opened from a city dot by keyboard: closing gives focus back to it. Read while rendering,
  // before the confirm button takes focus.
  const [opener] = useState(() => document.activeElement);
  const cancel = useCallback(() => {
    onCancel();
    if (opener instanceof SVGElement && opener.isConnected) opener.focus();
  }, [onCancel, opener]);
  useEscapeLayer(ref, cancel);
  // Esc inside the dialog always closes it, even under another page layer (e.g. the cookie banner).
  const onKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); cancel(); } };
  const price = useCityPrice(countryCode, city, deal);
  return (
    <motion.div
      ref={ref} role="dialog" aria-modal="false" onKeyDown={onKeyDown} aria-labelledby="bx-city-dialog-title"
      initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.2 }}
      className="absolute bottom-4 left-1/2 z-20 w-[min(92%,26rem)] -translate-x-1/2 rounded-2xl border border-[var(--bx-border)] bg-[var(--bx-surface-strong)] p-4 text-[var(--bx-ink)] shadow-[var(--bx-shadow)] backdrop-blur-md"
    >
      <h3 id="bx-city-dialog-title" className="text-base font-bold">{t('explorer.cityDialogTitle', 'Search in {{city}}?', { city })}</h3>
      <p className="mt-1 text-sm text-[var(--bx-ink-soft)]" role="status">
        {t('explorer.cityDialogBody', 'Show properties in {{city}}, {{country}}.', { city, country })}
        {listings > 0 && <> {t('explorer.properties', 'Properties')}: <strong>{listings}</strong></>}
      </p>
      <CityPriceLine state={price} deal={deal} reduceMotion={reduceMotion} />
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" autoFocus onClick={onConfirm}
          className="min-h-[44px] rounded-xl bg-[var(--bx-accent)] px-4 text-sm font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-[var(--bx-focus)] focus-visible:ring-offset-2">
          {t('explorer.cityDialogConfirm', 'Search in {{city}}', { city })}
        </button>
        <button type="button" onClick={cancel}
          className="min-h-[44px] rounded-xl px-4 text-sm font-medium text-[var(--bx-ink-soft)] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[var(--bx-focus)]">
          {t('explorer.cityDialogCancel', 'Not now')}
        </button>
      </div>
    </motion.div>
  );
};
