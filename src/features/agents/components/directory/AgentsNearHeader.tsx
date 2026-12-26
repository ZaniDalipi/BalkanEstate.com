import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

interface AgentsNearHeaderProps {
  /** "Centar, Skopje"; empty when the link holds only a map point. */
  place: string;
  /** Unknown while loading. */
  total?: number;
  radiusKm?: number;
  failed: boolean;
  onShowAll: () => void;
}

/** Heads the directory when it lists only the agents close to a place, with the way back to all of them. */
const AgentsNearHeader: React.FC<AgentsNearHeaderProps> = ({ place, total, radiusKm, failed, onShowAll }) => {
  const { t } = useTranslation('agents');
  return (
    <header className="bg-blue-900 px-4 py-6 sm:px-6 sm:py-10 lg:px-8 landscape:py-4">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <SoftIcon name="pin" className="mt-0.5 h-8 w-8 sm:h-10 sm:w-10" />
          <div className="min-w-0">
            <h1 className="break-words text-xl font-bold leading-tight text-white sm:text-3xl">
              {place ? t('near.title', { place, defaultValue: 'Agents near {{place}}' }) : t('near.titleNoName', 'Agents near your property')}
            </h1>
            <div className="mt-1.5 min-h-5 text-sm text-white/80 sm:text-base" aria-live="polite">
              {total === undefined && !failed && (
                <span aria-hidden="true" data-testid="near-count-skeleton" className="block h-4 w-56 max-w-full animate-shimmer rounded bg-gradient-to-r from-white/10 via-white/25 to-white/10 bg-[length:200%_100%] motion-reduce:animate-none" />
              )}
              {Boolean(total) && radiusKm !== undefined && t('near.found', { total, km: radiusKm, defaultValue: 'Found within {{km}} km: {{total}}' })}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onShowAll}
          className="min-h-11 shrink-0 rounded-xl border border-white/30 bg-white/10 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white landscape:min-h-8"
        >
          {t('near.showAll', 'Show all agents')}
        </button>
      </div>
    </header>
  );
};

export default AgentsNearHeader;
