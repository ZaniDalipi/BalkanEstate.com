import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowPathIcon, StarIcon } from '@/src/shared/icons';
import type { PromotionFilter, PromotionStats } from '../../../domain/promotionTypes';
import { TIER_CONFIG } from '../card/cardStyles';

const updatedAt = (timestamp: number) =>
  new Date(timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** Title, and the live sync status with a refresh button. */
export const MyPromotionsHeader: React.FC<{ isFetching: boolean; dataUpdatedAt: number; onRefresh: () => void }> = ({ isFetching, dataUpdatedAt, onRefresh }) => {
  const { t } = useTranslation(['account']);
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="bg-primary/10 p-3 rounded-full"><StarIcon className="w-6 h-6 text-primary" /></div>
        <div>
          <h2 className="text-xl font-bold text-neutral-800">{t('account:promotions.title', 'My Promotions')}</h2>
          <p className="text-sm text-neutral-500">{t('account:promotions.subtitle', 'Manage your promoted listings')}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 text-xs text-neutral-500">
          <div className={`w-2 h-2 rounded-full ${isFetching ? 'bg-yellow-500 animate-pulse' : 'bg-green-500'}`} />
          <span>{isFetching ? 'Syncing...' : t('common:ui.myPromotions.live', 'Live')}</span>
          <span className="text-neutral-400">|</span>
          <span>{t('common:ui.myPromotions.updated', 'Updated:')} {updatedAt(dataUpdatedAt)}</span>
        </div>
        <button
          onClick={onRefresh}
          disabled={isFetching}
          className="p-2 text-neutral-500 hover:text-neutral-700 hover:bg-neutral-100 rounded-lg transition-colors disabled:opacity-50"
          title={t('common:ui.myPromotions.refreshPromotions', 'Refresh promotions')}
          aria-label={t('common:ui.myPromotions.refreshPromotions', 'Refresh promotions')}
        >
          <ArrowPathIcon className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
        </button>
      </div>
    </div>
  );
};

/** Running promotions in all, and per tier. */
export const PromotionStatsCards: React.FC<{ stats: PromotionStats }> = ({ stats }) => {
  const { t } = useTranslation(['account']);
  const cards = [
    { value: stats.active, label: t('account:promotions.activePromotions'), box: 'bg-green-50 rounded-xl p-4 border border-green-100', num: 'text-green-700', text: 'text-green-600' },
    { value: stats.tierCounts.premium || 0, label: `${TIER_CONFIG.premium.icon} ${t('account:promotions.premiumPremiere')}`, box: 'bg-amber-50 rounded-xl p-4 border border-amber-200 shadow-[0_0_10px_rgba(255,184,0,0.15)]', num: 'text-amber-700', text: 'text-amber-600' },
    { value: stats.tierCounts.highlight || 0, label: `${TIER_CONFIG.highlight.icon} ${t('account:promotions.highlight')}`, box: 'bg-blue-50 rounded-xl p-4 border border-sky-200 shadow-[0_0_10px_rgba(14,165,233,0.15)]', num: 'text-sky-700', text: 'text-sky-600' },
    { value: stats.tierCounts.featured || 0, label: `${TIER_CONFIG.featured.icon} ${t('account:promotions.featured')}`, box: 'bg-blue-50 rounded-xl p-4 border border-violet-200 shadow-[0_0_10px_rgba(124,58,237,0.15)]', num: 'text-violet-600', text: 'text-violet-500' },
  ];
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards.map((c) => (
        <div key={c.label} className={c.box}>
          <div className={`text-2xl font-bold ${c.num}`}>{c.value}</div>
          <div className={`text-sm ${c.text}`}>{c.label}</div>
        </div>
      ))}
    </div>
  );
};

/** Running, ended or all, with counts. */
export const PromotionFilterTabs: React.FC<{ filter: PromotionFilter; stats: PromotionStats; onChange: (f: PromotionFilter) => void }> = ({ filter, stats, onChange }) => {
  const { t } = useTranslation(['account']);
  const tabs: { id: PromotionFilter; label: string }[] = [
    { id: 'active', label: `${t('account:promotions.active')} (${stats.active})` },
    { id: 'expired', label: `${t('account:promotions.expired')} (${stats.expired})` },
    { id: 'all', label: `${t('account:promotions.all')} (${stats.total})` },
  ];
  return (
    <div className="flex gap-2 bg-neutral-100 p-1 rounded-lg w-fit">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          aria-pressed={filter === tab.id}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${filter === tab.id ? 'bg-white text-primary shadow-sm' : 'text-neutral-600 hover:text-neutral-800'}`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
};

/** Nothing in this tab; on the running tab, an offer to promote a listing. */
export const PromotionsEmpty: React.FC<{ filter: PromotionFilter; onPromote: () => void }> = ({ filter, onPromote }) => {
  const { t } = useTranslation(['account']);
  return (
    <div className="text-center py-12 bg-neutral-50 rounded-xl border border-neutral-200">
      <StarIcon className="w-12 h-12 text-neutral-300 mx-auto mb-4" />
      <h3 className="text-lg font-semibold text-neutral-600 mb-2">
        {filter === 'active' ? t('account:promotions.noActive') : filter === 'expired' ? t('account:promotions.noExpired') : t('account:promotions.noPromotions')}
      </h3>
      <p className="text-neutral-500 mb-4">{filter === 'active' ? t('account:promotions.promoteHint') : t('account:promotions.historyHint')}</p>
      {filter === 'active' && (
        <button onClick={onPromote} className="bg-primary text-white font-semibold px-6 py-2 rounded-lg hover:bg-primary-dark transition-colors">
          {t('account:promotions.promoteButton')}
        </button>
      )}
    </div>
  );
};
