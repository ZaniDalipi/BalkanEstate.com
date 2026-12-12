/** Used / allowed for a role, a progress bar, and what that means. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { allowanceState, type RoleAllowance } from '../../../domain/roleAllowance';
import CouponSummary from './CouponSummary';

/** Full class names, so Tailwind finds them. */
const BAR = { red: 'bg-red-500', amber: 'bg-amber-500', emerald: 'bg-emerald-500' } as const;
const TEXT = { red: 'text-red-600', amber: 'text-amber-600', emerald: 'text-emerald-600' } as const;

const AllowanceMeter: React.FC<{ allowance: RoleAllowance; label: string }> = ({ allowance, label }) => {
    const { t } = useTranslation(['seller']);
    const { remaining, isLimitReached, percentUsed } = allowanceState(allowance);
    const monthly = allowance.isMonthlyReset;
    const tone = isLimitReached ? 'red' : remaining <= 2 ? 'amber' : 'emerald';

    const message = isLimitReached
        ? (monthly
            ? t('seller:roleSelector.monthlyLimitReached', 'Monthly limit reached. Resets next month.')
            : t('seller:roleSelector.limitReachedUpgrade'))
        : remaining <= 2
            ? (monthly
                ? t('seller:roleSelector.monthlyRemaining', { count: remaining, defaultValue: `${remaining} listing(s) remaining this month` })
                : t('seller:roleSelector.remainingListings', { count: remaining }))
            : (monthly
                ? t('seller:roleSelector.monthlyAvailable', { count: remaining, defaultValue: `${remaining} listing(s) available this month` })
                : t('seller:roleSelector.availableListings', { count: remaining }));

    return (
        <div className="space-y-2">
            {/* Show monthly listing limit for all users (new monthly reset model) */}
            <div className="flex items-center justify-between text-sm">
                <span className="text-gray-400">
                    {monthly ? t('seller:roleSelector.monthlyListings', 'This month') : t('seller:roleSelector.listings')}
                </span>
                <span className={`font-semibold ${isLimitReached ? 'text-red-600' : 'text-gray-700'}`}>
                    {allowance.used} / {allowance.limit}
                </span>
            </div>

            {/* Role-specific breakdown — meaningful for a user who lists under
                both roles: clarifies how many of the total above were created
                specifically as this role, e.g. a Pro user sharing one monthly
                quota across a private-seller and an agent listing. */}
            {allowance.roleCount > 0 && (
                <p className="text-xs text-gray-400">
                    {t('seller:roleSelector.asRole', { count: allowance.roleCount, role: label.toLowerCase() })}
                </p>
            )}

            {/* Progress bar */}
            <div className="w-full bg-gray-200 rounded-full h-1.5">
                <div
                    className={`h-1.5 rounded-full transition-all duration-300 ${BAR[tone]}`}
                    style={{ width: `${percentUsed}%` }}
                />
            </div>

            <p className={`text-xs ${TEXT[tone]} font-medium mt-1`}>{message}</p>

            {/* Promotion coupons for Pro users */}
            {allowance.isPro && (allowance.featuredCoupons || allowance.highlightedCoupons) ? (
                <CouponSummary allowance={allowance} />
            ) : null}
        </div>
    );
};

export default AllowanceMeter;
