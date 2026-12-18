import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { AppLink } from '@/src/app/router/AppLink';
import { paths } from '@/src/app/router/paths';
import { formatCount } from '../../domain/explorerStats';
import type { CountryStats } from '../../domain/explorerTypes';
import type { BalkanExplorer } from '../hooks/useBalkanExplorer';
import { useCountryName } from '../hooks/useCountryName';
import { CountryCount } from './CountryCount';
import { ShareCountryButton } from './ShareCountryButton';

const PRIMARY = 'min-h-[44px] rounded-xl bg-[var(--bx-accent)] px-4 text-sm font-semibold text-white shadow-md outline-none focus-visible:ring-2 focus-visible:ring-[var(--bx-focus)] focus-visible:ring-offset-2';
const SECONDARY = 'min-h-[44px] rounded-xl border border-[var(--bx-border)] bg-[var(--bx-surface-strong)] px-4 text-sm font-semibold text-[var(--bx-accent-ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--bx-focus)]';

const Stat: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="rounded-2xl bg-[var(--bx-segment)] px-3 py-2.5">
    <dt className="text-xs text-[var(--bx-ink-soft)]">{label}</dt>
    <dd className="mt-0.5 text-xl font-semibold text-[var(--bx-ink)]">{children}</dd>
  </div>
);

/** The frosted card for the selected country, or the prompt when none is. */
export const CountryDetailsCard: React.FC<{ explorer: BalkanExplorer; reduceMotion: boolean }> = ({ explorer, reduceMotion }) => {
  const { t } = useTranslation('home');
  const nameOf = useCountryName();
  const { selected, stats } = explorer;
  const country: CountryStats | undefined = selected && stats.status === 'ready' ? stats.byCode[selected.code] : undefined;
  const empty = !!selected && stats.status === 'ready' && (country?.total ?? 0) === 0;
  const regionTotal = stats.status === 'ready' ? Object.values(stats.byCode).reduce((n, c) => n + c.total, 0) : null;

  return (
    <div className="relative min-h-[220px] lg:min-h-[300px] rounded-[24px] border border-[var(--bx-border)] bg-[var(--bx-surface)] p-5 shadow-[var(--bx-shadow)] backdrop-blur-xl" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={selected?.key ?? 'none'}
          initial={reduceMotion ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
          transition={{ type: 'spring', stiffness: 260, damping: 26 }}>
          {!selected ? (
            <div className="flex min-h-[170px] flex-col lg:min-h-[260px] justify-center">
              <p className="text-sm text-[var(--bx-ink-soft)]">{t('explorer.pickPrompt', 'Select a country on the map to see what is available.')}</p>
              <p className="mt-3 text-sm font-medium text-[var(--bx-ink)]">
                {t('explorer.regionTotal', 'Properties across the region')}:{' '}
                {regionTotal === null ? <span aria-hidden="true" className="inline-block h-[1em] w-10 animate-shimmer rounded bg-[var(--bx-shimmer)] align-middle" /> : <span className="tabular-nums">{formatCount(regionTotal)}</span>}
              </p>
            </div>
          ) : (
            <>
              <h3 className="flex items-center gap-3 text-2xl font-bold text-[var(--bx-ink)]"><span aria-hidden="true" className="text-3xl">{selected.flag}</span>{nameOf(selected)}</h3>
              {stats.status === 'error' ? (
                <div role="alert" className="mt-4 text-sm text-[var(--bx-ink-soft)]">
                  <p>{t('explorer.loadFailed', 'Property numbers could not be loaded right now.')}</p>
                  <button type="button" onClick={explorer.retryStats} className={`${SECONDARY} mt-3`}>{t('explorer.retry', 'Try again')}</button>
                </div>
              ) : empty ? (
                <div className="mt-4 text-sm text-[var(--bx-ink-soft)]">
                  <p className="font-medium text-[var(--bx-ink)]">{t('explorer.noListingsTitle', 'No properties listed in {{country}} yet', { country: nameOf(selected) })}</p>
                  <p className="mt-1">{t('explorer.noListingsBody', 'Be one of the first to advertise here.')}</p>
                  <AppLink to={paths.createListing()} className={`${PRIMARY} mt-3 inline-flex items-center`}>{t('explorer.advertise', 'List a property')}</AppLink>
                </div>
              ) : (
                <dl className="mt-4 grid grid-cols-3 gap-2">
                  <Stat label={t('explorer.properties', 'Properties')}><CountryCount stats={stats} code={selected.code} /></Stat>
                  <Stat label={t('explorer.forSale', 'For sale')}><CountryCount stats={stats} code={selected.code} pick="sale" /></Stat>
                  <Stat label={t('explorer.forRent', 'For rent')}><CountryCount stats={stats} code={selected.code} pick="rent" /></Stat>
                </dl>
              )}
              {country && country.cities.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-medium text-[var(--bx-ink-soft)]">{t('explorer.popularCities', 'Cities with listings')}</p>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {country.cities.map((city) => (
                      <li key={city.slug}>
                        <button type="button" aria-pressed={explorer.filters.city === city.name} onClick={() => explorer.selectCity(city.name)}
                          className="min-h-[36px] rounded-full border border-[var(--bx-border)] bg-[var(--bx-surface-strong)] px-3 text-xs font-medium text-[var(--bx-ink)] outline-none aria-pressed:bg-[var(--bx-accent)] aria-pressed:text-white focus-visible:ring-2 focus-visible:ring-[var(--bx-focus)]">
                          {city.name} <span className="tabular-nums opacity-70">{formatCount(city.count)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="mt-5 flex flex-wrap gap-2">
                {!empty && <button type="button" onClick={explorer.exploreProperties} className={PRIMARY}>{t('explorer.exploreProperties', 'Explore properties')}</button>}
                <button type="button" onClick={explorer.exploreOnMap} className={SECONDARY}>{t('explorer.exploreOnMap', 'Explore on map')}</button>
                <ShareCountryButton countryKey={selected.key} countryName={nameOf(selected)} className={SECONDARY} />
                <button type="button" onClick={explorer.reset} className="min-h-[44px] rounded-xl px-3 text-sm font-medium text-[var(--bx-ink-soft)] outline-none underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-[var(--bx-focus)]">{t('explorer.reset', 'Reset map view')}</button>
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
