import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon, ChevronLeftIcon } from '@/src/shared/icons';
import type { PlanTab } from './usePlanPhotos';

interface Props {
  title?: string;
  hasPhotos: boolean;
  tab: PlanTab;
  setTab: (tab: PlanTab) => void;
  onClose: () => void;
}

const tabButton = (active: boolean) => `px-4 sm:px-5 h-8 rounded-full text-sm transition-colors ${active ? 'bg-white text-blue-700 font-semibold shadow' : 'text-white/80 hover:text-white'}`;

/** Header: back + title · Photos / Floor Plan tabs · close. */
const FloorPlanHeader: React.FC<Props> = ({ title, hasPhotos, tab, setTab, onClose }) => {
  const { t } = useTranslation(['property']);
  return (
    <header className="flex-shrink-0 grid grid-cols-[1fr_auto_1fr] items-center gap-2 h-14 px-2 sm:px-4 border-b border-black/60">
        <button
            type="button"
            onClick={onClose}
            className="justify-self-start flex items-center gap-1.5 min-w-0 max-w-full h-10 pl-1 pr-2 rounded-lg text-white/90 hover:text-white hover:bg-white/10 transition-colors"
            aria-label={t('property:floorPlan.viewer.close', 'Close floor plan viewer')}
        >
            <ChevronLeftIcon className="w-5 h-5 flex-shrink-0" />
            <span className="hidden sm:block truncate text-sm sm:text-base">{title}</span>
        </button>

        <div className="flex items-center p-1 rounded-full bg-white/10" role="tablist">
            {hasPhotos && (
                <button type="button" role="tab" aria-selected={tab === 'photos'} onClick={() => setTab('photos')} className={tabButton(tab === 'photos')}>
                    {t('property:floorPlan.viewer.photosTab', 'Photos')}
                </button>
            )}
            <button type="button" role="tab" aria-selected={tab === 'plan'} onClick={() => setTab('plan')} className={tabButton(tab === 'plan')}>
                {t('property:floorPlan.viewer.floorPlanTab', 'Floor Plan')}
            </button>
        </div>

        <button
            type="button"
            onClick={onClose}
            className="justify-self-end w-10 h-10 flex items-center justify-center rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            aria-label={t('property:floorPlan.viewer.close', 'Close floor plan viewer')}
            title={t('property:floorPlan.viewer.closeShortcut', 'Close (Esc)')}
        >
            <XMarkIcon className="w-5 h-5" />
        </button>
    </header>
  );
};

export default FloorPlanHeader;
