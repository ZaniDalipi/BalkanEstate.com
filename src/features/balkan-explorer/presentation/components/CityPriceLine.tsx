import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { formatEuro } from '@/src/features/market-pages';
import type { ExplorerDeal } from '../../domain/explorerTypes';
import type { CityPriceState } from '../hooks/useCityPrice';

interface Props {
  state: CityPriceState;
  deal: ExplorerDeal;
  reduceMotion: boolean;
}

/** "Typical asking price: €120,000 · €1,500/m²" for the city in the dialog; nothing when there is no median. */
export const CityPriceLine: React.FC<Props> = ({ state, deal, reduceMotion }) => {
  const { t, i18n } = useTranslation('home');
  if (state.status === 'loading') {
    return <span aria-hidden="true" data-testid="bx-city-price-loading" className={`mt-2 block h-4 w-48 rounded bg-[var(--bx-shimmer)] ${reduceMotion ? '' : 'animate-shimmer'}`} />;
  }
  const { price } = state;
  if (!price) return null;
  const lang = i18n.language;
  const median = formatEuro(price.median, lang);
  return (
    <motion.p initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className="mt-2 text-sm text-[var(--bx-ink)]">
      {deal === 'rent'
        ? t('explorer.cityPriceRent', 'Typical rent: {{price}} a month', { price: median })
        : t('explorer.cityPriceSale', 'Typical asking price: {{price}}', { price: median })}
      {price.perSqm !== null && (
        <span className="text-[var(--bx-ink-soft)]"> · {t('explorer.cityPricePerSqm', '{{price}}/m²', { price: formatEuro(price.perSqm, lang) })}</span>
      )}
    </motion.p>
  );
};
