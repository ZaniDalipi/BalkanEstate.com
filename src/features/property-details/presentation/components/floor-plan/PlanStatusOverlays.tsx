import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

interface Props {
  annotating: boolean;
  isLoading: boolean;
  hasError: boolean;
  onRetry: () => void;
  onClose: () => void;
}

/** Over the plan: the annotate-mode hint, the loading spinner, or the load error. */
const PlanStatusOverlays: React.FC<Props> = ({ annotating, isLoading, hasError, onRetry, onClose }) => {
  const { t } = useTranslation(['property', 'common']);
  return (
    <>
      {/* Mode hint banner */}
      {annotating && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
              <div className="flex items-center gap-2 px-4 py-2 bg-amber-500/20 text-amber-200 text-xs sm:text-sm rounded-full backdrop-blur-md border border-amber-500/30 animate-pulse">
                  <SoftIcon name="pencil" className="w-5 h-5 flex-shrink-0" />
                  {t('property:floorPlan.viewer.clickToAddLabel', 'Click anywhere on the floor plan to add a room label')}
              </div>
          </div>
      )}

      {/* Loading state */}
      {isLoading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center">
              <div className="flex flex-col items-center gap-4">
                  <div className="w-12 h-12 border-3 border-white/20 border-t-white rounded-full animate-spin" />
                  <span className="text-white/70 text-sm">{t('property:floorPlan.viewer.loading', 'Loading floor plan...')}</span>
              </div>
          </div>
      )}

      {/* Error state */}
      {hasError && (
          <div className="absolute inset-0 z-20 flex items-center justify-center">
              <div className="flex flex-col items-center gap-4 p-8 bg-neutral-900/90 rounded-2xl border border-red-500/30 max-w-sm mx-4">
                  <SoftIcon name="warning" className="w-16 h-16" />
                  <div className="text-center">
                      <h3 className="text-white font-semibold text-lg mb-1">{t('property:floorPlan.viewer.loadFailed', 'Failed to Load Floor Plan')}</h3>
                      <p className="text-white/60 text-sm">{t('property:floorPlan.viewer.loadFailedDesc', 'The floor plan image could not be loaded. It may have been moved or deleted.')}</p>
                  </div>
                  <div className="flex gap-3">
                      <button
                          onClick={onRetry}
                          className="px-4 py-2 bg-white/10 text-white text-sm rounded-lg hover:bg-white/20 transition-colors"
                      >
                          {t('common:retry', 'Retry')}
                      </button>
                      <button
                          onClick={onClose}
                          className="px-4 py-2 bg-red-500/20 text-red-300 text-sm rounded-lg hover:bg-red-500/30 transition-colors"
                      >
                          {t('common:close', 'Close')}
                      </button>
                  </div>
              </div>
          </div>
      )}
    </>
  );
};

export default PlanStatusOverlays;
