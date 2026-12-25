import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import type { CreateCouponData } from '../hooks/usePromotionCouponManager';
import CouponPresets from './promotion-coupon-form/CouponPresets';
import CouponDiscountFields from './promotion-coupon-form/CouponDiscountFields';
import CouponDurationField from './promotion-coupon-form/CouponDurationField';
import CouponValidityFields from './promotion-coupon-form/CouponValidityFields';
import CouponUsageFields from './promotion-coupon-form/CouponUsageFields';
import CouponTierField from './promotion-coupon-form/CouponTierField';

// ============================================================================
// Create Coupon Modal
// ============================================================================

interface CreateCouponModalProps {
  newCoupon: CreateCouponData;
  setNewCoupon: React.Dispatch<React.SetStateAction<CreateCouponData>>;
  couponDuration: number;
  setCouponDuration: (days: number) => void;
  durationOptions: ReadonlyArray<{ value: number; label: string }>;
  applyPreset: (preset: 'test100' | 'welcome' | 'seasonal') => void;
  getTierBadgeColor: (tier: string) => string;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  isCreating: boolean;
}

export const CreateCouponModal: React.FC<CreateCouponModalProps> = ({
  newCoupon,
  setNewCoupon,
  couponDuration,
  setCouponDuration,
  durationOptions,
  applyPreset,
  getTierBadgeColor,
  onSubmit,
  onClose,
  isCreating,
}) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
          <h3 className="text-xl font-bold">{t('admin:promotionCoupons.createCoupon', 'Create Promotion Coupon')}</h3>
          <button onClick={onClose}>
            <XMarkIcon className="w-6 h-6 text-gray-500 hover:text-gray-700" />
          </button>
        </div>

        {/* Quick Presets */}
        <CouponPresets applyPreset={applyPreset} />

        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:promotionCoupons.form.code', 'Code')} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={newCoupon.code}
              onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg font-mono uppercase"
              placeholder={t('admin:promotionCoupons.form.codePlaceholder', 'SUMMER25')}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:promotionCoupons.form.description', 'Description')}</label>
            <input
              type="text"
              value={newCoupon.description}
              onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              placeholder={t('admin:promotionCoupons.form.descriptionPlaceholder', 'Summer promotion - 25% off')}
            />
          </div>

          <CouponDiscountFields newCoupon={newCoupon} setNewCoupon={setNewCoupon} />

          {/* Coupon Duration */}
          <CouponDurationField couponDuration={couponDuration} setCouponDuration={setCouponDuration} durationOptions={durationOptions} />

          <CouponValidityFields
            newCoupon={newCoupon}
            setNewCoupon={setNewCoupon}
            couponDuration={couponDuration}
            setCouponDuration={setCouponDuration}
          />

          <CouponUsageFields newCoupon={newCoupon} setNewCoupon={setNewCoupon} />

          <CouponTierField newCoupon={newCoupon} setNewCoupon={setNewCoupon} getTierBadgeColor={getTierBadgeColor} />

          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newCoupon.isPublic}
                onChange={(e) => setNewCoupon({ ...newCoupon, isPublic: e.target.checked })}
                className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
              />
              <span className="text-sm font-medium text-gray-700">{t('admin:promotionCoupons.form.publicCoupon', 'Public Coupon')}</span>
            </label>
            <p className="text-xs text-gray-500 mt-1 ml-6">
              {t('admin:promotionCoupons.form.publicCouponDesc', 'Public coupons can be displayed to users on the promotion page')}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:promotionCoupons.form.internalNotes', 'Internal Notes')}
            </label>
            <textarea
              value={newCoupon.notes}
              onChange={(e) => setNewCoupon({ ...newCoupon, notes: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              rows={2}
              placeholder={t('admin:promotionCoupons.form.notesPlaceholder', 'Internal notes about this coupon...')}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
            >
              {t('admin:common.cancel', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="flex-1 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium disabled:opacity-50"
            >
              {isCreating ? t('admin:promotionCoupons.form.creating', 'Creating...') : t('admin:promotionCoupons.form.createCoupon', 'Create Coupon')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
