import React from 'react';
import { useTranslation } from 'react-i18next';
import { DocumentArrowDownIcon, ArrowLeftIcon } from '@/constants';
import { goBack } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { SoftIcon } from '@/src/shared/illustrations';
import type { DashboardOverview, Period } from '../../../domain/viewStats';
import { PERIOD_OPTIONS } from '../../../domain/periods';
import QuickStat from './QuickStat';

interface AnalyticsHeroProps {
  overview: DashboardOverview | undefined;
  isPremium: boolean;
  isLoading: boolean;
  period: Period;
  onPeriodChange: (period: Period) => void;
  onDownload: () => void;
  isDownloading: boolean;
}

/** The gradient header: back, title, period picker, CSV download (Pro) and the quick numbers. */
const AnalyticsHero: React.FC<AnalyticsHeroProps> = ({
  overview, isPremium, isLoading, period, onPeriodChange, onDownload, isDownloading,
}) => {
  const { t } = useTranslation(['analytics', 'common']);
  return (
    <div className="relative mb-8 rounded-3xl overflow-hidden">
      {/* Gradient background */}
      <div className="absolute inset-0 bg-gradient-to-r from-purple-600 via-blue-600 to-indigo-600" />
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-30" />

      {/* Animated orbs */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 animate-pulse-glow" />
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-300/20 rounded-full blur-2xl translate-y-1/2 -translate-x-1/4 animate-pulse-glow" style={{ animationDelay: '2s' }} />

      <div className="relative px-6 py-8 md:px-8 md:py-10">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          {/* Left side - Title and stats */}
          <div className="flex items-start gap-4">
            <button
              onClick={() => goBack(paths.home())}
              aria-label={t('common:back')}
              className="p-2.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 hover:bg-white/20 transition-all group"
            >
              <ArrowLeftIcon className="h-5 w-5 text-white group-hover:-translate-x-0.5 transition-transform" />
            </button>
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-white/20 backdrop-blur-sm rounded-xl">
                  <SoftIcon name="rocket" className="h-7 w-7" />
                </div>
                <h1 className="text-2xl md:text-3xl font-bold text-white">
                  {t('analytics:title')}
                </h1>
                {isPremium && (
                  <span className="flex items-center gap-1 px-2.5 py-1 bg-amber-400/90 text-amber-900 text-xs font-bold rounded-full">
                    <SoftIcon name="star" className="h-4 w-4" />
                    PRO
                  </span>
                )}
              </div>
              <p className="text-white/70 text-sm md:text-base">{t('analytics:subtitle')}</p>
            </div>
          </div>

          {/* Right side - Controls */}
          <div className="flex items-center gap-3">
            {/* Period selector - Glass style */}
            <div className="flex bg-white/10 backdrop-blur-sm rounded-xl border border-white/20 p-1">
              {PERIOD_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => onPeriodChange(opt.value)}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                    period === opt.value
                      ? 'bg-white text-purple-700 shadow-lg'
                      : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {t(`analytics:periods.${opt.value}`)}
                </button>
              ))}
            </div>

            {/* Download button */}
            {isPremium && (
              <button
                onClick={onDownload}
                disabled={isDownloading}
                aria-label={t('analytics:report.exportCsv')}
                className="p-3 bg-white/20 backdrop-blur-sm text-white rounded-xl hover:bg-white/30 transition-all border border-white/20 disabled:opacity-50 group"
              >
                <DocumentArrowDownIcon className="h-5 w-5 group-hover:scale-110 transition-transform" />
              </button>
            )}
          </div>
        </div>

        {/* Quick stats row */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          <QuickStat
            label={t('analytics:stats.today')}
            value={overview?.todayViews || 0}
            icon={<SoftIcon name="bolt" className="h-6 w-6" />}
            loading={isLoading}
          />
          <QuickStat
            label={t('analytics:stats.weekly')}
            value={overview?.weeklyViews || 0}
            change={overview?.weeklyChange}
            icon={<SoftIcon name="flame" className="h-6 w-6" />}
            loading={isLoading}
          />
          <QuickStat
            label={t('analytics:stats.monthly')}
            value={overview?.monthlyViews || 0}
            change={overview?.monthlyChange}
            icon={<SoftIcon name="chart" className="h-6 w-6" />}
            loading={isLoading}
          />
          <QuickStat
            label={t('analytics:stats.properties')}
            value={overview?.totalProperties || 0}
            icon={<SoftIcon name="home" className="h-6 w-6" />}
            loading={isLoading}
          />
        </div>
      </div>
    </div>
  );
};

export default AnalyticsHero;
