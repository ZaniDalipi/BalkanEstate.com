import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { PromotionHistoryItem, PromotionHistoryResponse } from '@/src/shared/types';

const TIER_CONFIG: Record<string, { color: string; bg: string; icon: SoftIconName }> = {
  premium: { color: 'text-amber-700', bg: 'bg-amber-100', icon: 'crown' },
  highlight: { color: 'text-sky-700', bg: 'bg-sky-100', icon: 'diamond' },
  featured: { color: 'text-violet-600', bg: 'bg-violet-50', icon: 'star' },
  standard: { color: 'text-gray-700', bg: 'bg-gray-100', icon: 'star' },
};

/** Promotions, days, views and inquiries, then the total spent. */
export const HistoryTotals: React.FC<{ totals: PromotionHistoryResponse['totals'] }> = ({ totals }) => {
  const { t } = useTranslation(['seller', 'common']);
  const stats = [
    { value: totals.totalPromotions, label: t('seller:promotionHistory.promotions', 'Promotions'), box: 'bg-blue-50', text: 'text-blue-600', sub: 'text-blue-600/70' },
    { value: totals.totalDaysPromoted, label: t('seller:promotionHistory.daysPromoted', 'Days Promoted'), box: 'bg-green-50', text: 'text-green-600', sub: 'text-green-600/70' },
    { value: totals.totalViews, label: t('seller:promotionHistory.viewsGenerated', 'Views Generated'), box: 'bg-blue-50', text: 'text-purple-600', sub: 'text-purple-600/70' },
    { value: totals.totalInquiries, label: t('seller:promotionHistory.inquiries', 'Inquiries'), box: 'bg-amber-50', text: 'text-amber-600', sub: 'text-amber-600/70' },
  ];
  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {stats.map((s) => (
          <div key={s.label} className={`${s.box} rounded-xl p-4 text-center`}>
            <div className={`text-2xl font-bold ${s.text}`}>{s.value}</div>
            <div className={`text-xs ${s.sub}`}>{s.label}</div>
          </div>
        ))}
      </div>
      <div className="bg-neutral-50 rounded-xl p-4 mb-6 flex items-center justify-between">
        <span className="text-neutral-600 font-medium">{t('seller:promotionHistory.totalSpent', 'Total Spent on Promotions')}</span>
        <span className="text-xl font-bold text-neutral-800">€{totals.totalSpent.toFixed(2)}</span>
      </div>
    </>
  );
};

const Pill: React.FC<{ className: string; children: React.ReactNode }> = ({ className, children }) => (
  <span className={`${className} text-xs font-semibold px-2 py-1 rounded-full`}>{children}</span>
);

/** One past or running promotion: tier, badges, price, dates, results. */
export const HistoryEntry: React.FC<{ item: PromotionHistoryItem }> = ({ item }) => {
  const { t } = useTranslation(['seller', 'common']);
  const tier = TIER_CONFIG[item.tier] || TIER_CONFIG.standard;
  return (
    <div className={`rounded-xl border-2 p-4 transition-all ${item.isActive ? 'border-green-300 bg-green-50/50' : 'border-neutral-200 bg-white'}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full ${tier.bg} ${tier.color} text-sm font-semibold`}>
            <SoftIcon name={tier.icon} className="w-5 h-5" />
            <span>{item.tierInfo?.name || item.tier}</span>
          </span>
          {item.hasUrgentBadge && (
            <Pill className="inline-flex items-center gap-1 bg-red-100 text-red-700">
              <SoftIcon name="flame" className="w-4 h-4" /> {t('seller:promotionHistory.urgentBadge', 'Urgent')}
            </Pill>
          )}
          {item.isActive && <Pill className="bg-green-100 text-green-700">{t('seller:promotionHistory.activeStatus', 'Active')}</Pill>}
          {item.isFromAgencyAllocation && <Pill className="bg-blue-100 text-blue-700">{t('seller:promotionHistory.agencyBadge', 'Agency')}</Pill>}
        </div>
        <div className="text-right">
          <div className="font-bold text-neutral-800">{item.price === 0 ? t('seller:promotionHistory.freeLabel', 'Free') : `€${item.price.toFixed(2)}`}</div>
          <div className="text-xs text-neutral-500">{item.duration} {t('seller:promotionHistory.daysLabel', 'days')}</div>
        </div>
      </div>
      <div className="flex items-center gap-4 text-sm text-neutral-600 mb-3">
        <div className="flex items-center gap-1">
          <SoftIcon name="clock" className="w-5 h-5" />
          <span>{new Date(item.startDate).toLocaleDateString()}</span>
          <span className="text-neutral-400">→</span>
          <span>{new Date(item.endDate).toLocaleDateString()}</span>
        </div>
        {item.isActive && (
          <span className="text-green-600 font-medium">{t('seller:promotionHistory.daysLeft', '{{count}} days left', { count: item.daysRemaining })}</span>
        )}
      </div>
      <div className="flex items-center gap-4 text-sm">
        <div className="flex items-center gap-1 text-blue-600">
          <SoftIcon name="eye" className="w-5 h-5" />
          <span>{t('seller:promotionHistory.viewsLabel', '{{count}} views', { count: item.performance.views })}</span>
        </div>
        <div className="flex items-center gap-1 text-green-600">
          <SoftIcon name="chat" className="w-5 h-5" />
          <span>{t('seller:promotionHistory.inquiriesLabel', '{{count}} inquiries', { count: item.performance.inquiries })}</span>
        </div>
        <div className="flex items-center gap-1 text-amber-600">
          <span>{t('seller:promotionHistory.savesLabel', '{{count}} saves', { count: item.performance.saves })}</span>
        </div>
      </div>
      {item.autoExtend && (
        <div className="mt-2 flex items-center gap-1 text-xs text-indigo-600">
          <SoftIcon name="refresh" className="w-4 h-4" />
          <span>{t('seller:promotionHistory.autoExtendEnabled', 'Auto-extend enabled')}</span>
        </div>
      )}
    </div>
  );
};
