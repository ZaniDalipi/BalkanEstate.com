import React from 'react';
import { useTranslation } from 'react-i18next';
import { PencilIcon, TrashIcon, CheckIcon } from '@/src/shared/icons';
import { PromotionPlan } from '../../../data/promotionPlanAdminApi';

// ============================================================================
// PlanCard Component
// ============================================================================

export const PlanCard: React.FC<{
  plan: PromotionPlan;
  onEdit: () => void;
  onDelete: () => void;
  onToggleStatus: () => void;
  isMutating?: boolean;
}> = ({ plan, onEdit, onDelete, onToggleStatus, isMutating }) => {
  const { t } = useTranslation(['admin']);

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'featured': return 'bg-purple-100 text-purple-700';
      case 'highlight': return 'bg-cyan-100 text-cyan-700';
      case 'premium': return 'bg-amber-100 text-amber-700';
      case 'spotlight': return 'bg-gray-100 text-gray-700';
      case 'homepage': return 'bg-orange-100 text-orange-700';
      case 'addon': return 'bg-blue-100 text-blue-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getHeaderGradient = () => {
    if (plan.isSpecialOffer) return 'bg-rose-500';
    if (plan.isAddOn) return 'bg-primary';
    if (plan.category === 'listing') return 'bg-primary';
    return 'bg-amber-500';
  };

  const getOfferStatus = () => {
    if (!plan.isSpecialOffer) return null;
    const now = new Date();
    if (plan.availableTo && new Date(plan.availableTo) < now) return 'expired';
    if (plan.availableFrom && new Date(plan.availableFrom) > now) return 'scheduled';
    return 'active';
  };

  const offerStatus = getOfferStatus();

  return (
    <div className={`bg-white rounded-2xl shadow-lg overflow-hidden border-2 transition-all hover:shadow-md ${
      !plan.isActive ? 'opacity-60 border-gray-200' : plan.highlighted ? 'border-amber-300' : plan.isAddOn ? 'border-blue-300' : 'border-transparent'
    }`}>
      {/* Header */}
      <div className={`p-4 ${getHeaderGradient()}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{plan.icon}</span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-white text-lg">{plan.name}</h3>
                {plan.isAddOn && (
                  <span className="px-2 py-0.5 bg-white/30 text-white text-xs font-bold rounded-full">
                    {t('admin:promotionPlans.addOn', 'Add-on')}
                  </span>
                )}
                {plan.isSpecialOffer && (
                  <span className="px-2 py-0.5 bg-white/30 text-white text-xs font-bold rounded-full">
                    {plan.offerLabel || t('admin:promotionPlans.specialOffer', 'Special Offer')}
                  </span>
                )}
              </div>
              <p className="text-white/80 text-sm">{plan.description}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            {plan.badge && !plan.isAddOn && (
              <span className="px-2 py-1 bg-white/20 text-white text-xs font-bold rounded-full backdrop-blur-sm">
                {plan.badge}
              </span>
            )}
            {offerStatus && (
              <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                offerStatus === 'expired' ? 'bg-red-500/30 text-red-100' :
                offerStatus === 'scheduled' ? 'bg-blue-500/30 text-blue-100' :
                'bg-green-500/30 text-green-100'
              }`}>
                {offerStatus === 'expired' ? t('admin:ui.promotionPlansManagerForm.expired', 'Expired') : offerStatus === 'scheduled' ? t('admin:ui.promotionPlansManagerForm.scheduled', 'Scheduled') : t('admin:ui.promotionPlansManagerForm.live', 'Live')}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Pricing */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center gap-2 mb-2">
          <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getTierColor(plan.tier)}`}>
            {plan.tier.charAt(0).toUpperCase() + plan.tier.slice(1)}
          </span>
          {plan.visibilityMultiplier && (
            <span className="px-2 py-0.5 text-xs bg-green-100 text-green-700 rounded-full">
              {plan.visibilityMultiplier} visibility
            </span>
          )}
        </div>

        {/* Duration-based pricing display */}
        {plan.category === 'agency' ? (
          <div className="mt-3 text-center p-3 bg-amber-50 rounded-lg border border-amber-200">
            <div className="text-xs text-amber-600 font-medium">{t('admin:promotionPlans.perWeek', 'per week')}</div>
            <div className="text-3xl font-bold text-amber-600">&euro;{plan.pricing.duration7 || 0}</div>
            <div className="text-xs text-gray-500 mt-1">{t('admin:promotionPlans.featuredEverywhere', 'Featured everywhere on platform')}</div>
          <div className="grid grid-cols-4 gap-1.5 mt-3">
            <div className="text-center p-2 bg-amber-50 rounded-lg border border-amber-200">
              <div className="text-[10px] text-amber-600 font-medium">{t('admin:ui.promotionPlansManagerForm.n7Days', '7 days')}</div>
              <div className="font-bold text-amber-600 text-sm">&euro;{plan.pricing.duration7 || 0}</div>
            </div>
            <div className="text-center p-2 bg-amber-50 rounded-lg border border-amber-200">
              <div className="text-[10px] text-amber-600 font-medium">{t('admin:ui.promotionPlansManagerForm.n14Days', '14 days')}</div>
              <div className="font-bold text-amber-600 text-sm">&euro;{plan.pricing.duration14 || 0}</div>
            </div>
            <div className="text-center p-2 bg-amber-50 rounded-lg border border-amber-200">
              <div className="text-[10px] text-amber-600 font-medium">{t('admin:ui.promotionPlansManagerForm.n28Days', '28 days')}</div>
              <div className="font-bold text-amber-600 text-sm">&euro;{plan.pricing.duration28 || 0}</div>
            </div>
            <div className="text-center p-2 bg-amber-50 rounded-lg border border-amber-200">
              <div className="text-[10px] text-amber-600 font-medium">{t('admin:ui.promotionPlansManagerForm.n90Days', '90 days')}</div>
              <div className="font-bold text-amber-600 text-sm">&euro;{plan.pricing.duration90 || 0}</div>
            </div>
          </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 mt-3">
            <div className="text-center p-2 bg-gray-50 rounded-lg">
              <div className="text-xs text-gray-500">{t('admin:promotionPlans.sevenDays', '7 days')}</div>
              <div className="font-bold text-gray-900">&euro;{plan.pricing.duration7 || 0}</div>
            </div>
            <div className="text-center p-2 bg-gray-50 rounded-lg">
              <div className="text-xs text-gray-500">{t('admin:promotionPlans.thirtyDays', '30 days')}</div>
              <div className="font-bold text-gray-900">&euro;{plan.pricing.duration30 || 0}</div>
            </div>
            <div className="text-center p-2 bg-gray-50 rounded-lg">
              <div className="text-xs text-gray-500">{t('admin:promotionPlans.ninetyDays', '90 days')}</div>
              <div className="font-bold text-gray-900">&euro;{plan.pricing.duration90 || 0}</div>
            </div>
          </div>
        )}
      </div>

      {/* Features */}
      <div className="p-4 border-b border-gray-100">
        <div className="text-xs font-semibold text-gray-500 uppercase mb-2">{t('admin:promotionPlans.features', 'Features')}</div>
        <ul className="space-y-1">
          {plan.features.slice(0, 3).map((feature, i) => (
            <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
              <CheckIcon className="w-4 h-4 text-green-500 flex-shrink-0" />
              <span className="truncate">{feature}</span>
            </li>
          ))}
          {plan.features.length > 3 && (
            <li className="text-xs text-gray-400">{t('admin:promotionPlans.moreFeatures', '+{{count}} more features', { count: plan.features.length - 3 })}</li>
          )}
        </ul>
      </div>

      {/* Availability Period (special offers) */}
      {plan.isSpecialOffer && (plan.availableFrom || plan.availableTo) && (
        <div className="px-4 py-2 border-b border-gray-100 bg-rose-50/50">
          <div className="text-xs text-gray-500 font-medium mb-1">{t('admin:promotionPlans.availability', 'Availability')}</div>
          <div className="flex items-center gap-2 text-xs text-gray-600">
            {plan.availableFrom && <span>{new Date(plan.availableFrom).toLocaleDateString()}</span>}
            <span>&rarr;</span>
            {plan.availableTo && <span>{new Date(plan.availableTo).toLocaleDateString()}</span>}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="p-4 flex items-center justify-between">
        <button
          onClick={onToggleStatus}
          disabled={isMutating}
          className={`px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
            plan.isActive
              ? 'bg-green-100 text-green-700 hover:bg-green-200'
              : 'bg-red-100 text-red-700 hover:bg-red-200'
          } ${isMutating ? 'opacity-50 cursor-wait' : ''}`}
        >
          {isMutating ? (
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
              {t('admin:common.updating', 'Updating...')}
            </span>
          ) : (
            plan.isActive ? t('admin:common.active', 'Active') : t('admin:common.inactive', 'Inactive')
          )}
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={onEdit}
            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            title={t('admin:common.edit', 'Edit')}
          >
            <PencilIcon className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            title={t('admin:common.delete', 'Delete')}
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
