import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

export type NeighbourhoodView = 'cards' | 'map';

const ORDER: readonly NeighbourhoodView[] = ['cards', 'map'];

/** Cards or map: a real tablist, arrow keys move between the two. */
const NeighbourhoodViewTabs: React.FC<{ active: NeighbourhoodView; onChange: (view: NeighbourhoodView) => void }> = ({ active, onChange }) => {
  const { t } = useTranslation();
  const labels: Record<NeighbourhoodView, { text: string; icon: SoftIconName }> = {
    cards: { text: t('exploreCities:ui.neighbourhoodCards.viewCards', 'Neighbourhoods'), icon: 'building' },
    map: { text: t('exploreCities:ui.cityDashboard.interactiveMap', 'Interactive Map'), icon: 'globe' },
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    onChange(ORDER[(ORDER.indexOf(active) + 1) % ORDER.length]);
  };

  return (
    <div
      role="tablist"
      aria-label={t('exploreCities:ui.neighbourhoodCards.viewsLabel', 'Neighbourhood views')}
      onKeyDown={onKeyDown}
      className="flex sm:inline-flex items-center gap-1 p-1 bg-white border border-neutral-200 rounded-2xl shadow-sm w-full sm:w-fit"
    >
      {ORDER.map(view => {
        const selected = view === active;
        return (
          <button
            key={view}
            type="button"
            role="tab"
            id={`neighbourhood-tab-${view}`}
            aria-selected={selected}
            aria-controls={`neighbourhood-panel-${view}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(view)}
            className={`min-h-[44px] flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 sm:px-4 whitespace-nowrap rounded-xl text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
              selected ? 'bg-primary text-white shadow' : 'text-neutral-600 hover:bg-neutral-100'
            }`}
          >
            <SoftIcon name={labels[view].icon} className="hidden sm:block w-5 h-5" />
            {labels[view].text}
          </button>
        );
      })}
    </div>
  );
};

export default NeighbourhoodViewTabs;
