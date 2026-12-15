/** A Pro role's promotion coupons and how long each runs. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { RoleAllowance } from '../../../domain/roleAllowance';

const CouponSummary: React.FC<{ allowance: RoleAllowance }> = ({ allowance }) => {
    const { t } = useTranslation(['seller']);
    const { featuredCoupons, highlightedCoupons, featuredDuration, highlightedDuration, usedCoupons } = allowance;
    return (
        <div className="mt-2 p-2 glass-fieldset border-purple-200 rounded text-xs space-y-1.5">
            <p className="text-purple-600 font-semibold flex items-center gap-1">
                <SoftIcon name="ticket" className="w-5 h-5" /> {t('seller:ui.roleSelector.promotionCoupons', 'Promotion Coupons')}
            </p>
            <div className="grid grid-cols-2 gap-2">
                <div className="bg-gray-50 p-1.5 rounded">
                    <p className="text-purple-600 font-medium">
                        <SoftIcon name="star" className="inline-block w-4 h-4 mr-1 align-[-3px]" />
                        {t('seller:ui.roleSelector.featured', 'Featured:')} {featuredCoupons}
                    </p>
                    <p className="text-purple-500 text-[11px]">
                        {featuredDuration} {t('seller:ui.roleSelector.daysEach', 'days each')}
                    </p>
                </div>
                <div className="bg-gray-50 p-1.5 rounded">
                    <p className="text-amber-500 font-medium">
                        <SoftIcon name="flame" className="inline-block w-4 h-4 mr-1 align-[-3px]" />
                        {t('seller:ui.roleSelector.highlighted', 'Highlighted:')} {highlightedCoupons}
                    </p>
                    <p className="text-amber-500 text-[11px]">
                        {highlightedDuration} {t('seller:ui.roleSelector.daysEach', 'days each')}
                    </p>
                </div>
            </div>
            {usedCoupons ? (
                <p className="text-purple-500 text-[11px]">
                    {t('seller:ui.roleSelector.usedThisMonth', 'Used this month:')} {usedCoupons}
                </p>
            ) : null}
        </div>
    );
};

export default CouponSummary;
