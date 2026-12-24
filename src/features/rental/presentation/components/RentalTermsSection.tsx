import React from 'react';
import { useTranslation } from 'react-i18next';
import { Property } from '@/src/shared/types/models';
import { getCurrencySymbol } from '@/src/shared/utils/currency';
import { SoftIcon } from '@/src/shared/illustrations';
import { availableLater, leaseDurationText } from '../../domain/rentalTerms';
import { IncludedTerm, TermItem } from './terms/TermItem';
import { StayExtras, StayTerms } from './terms/StayTerms';
import TenantRequirements from './terms/TenantRequirements';

interface RentalTermsSectionProps {
    property: Property;
}

/** The terms of a rental: period, deposit, length, availability, what is included. */
const RentalTermsSection: React.FC<RentalTermsSectionProps> = ({ property }) => {
    const { t } = useTranslation(['rental']);

    if (property.listingType !== 'rent') return null;

    const currencySymbol = getCurrencySymbol(property.country);
    const isDaily = property.rentPeriod === 'daily';
    const isWeekly = property.rentPeriod === 'weekly';
    const rentPeriodLabel = isWeekly ? t('rental:details.weekly') : isDaily ? t('rental:details.daily') : t('rental:details.monthly');
    const lease = leaseDurationText(property);
    const laterDate = availableLater(property.availableFrom, new Date());
    const requirements = property.tenantRequirements ?? [];

    return (
        <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden">
            <div className="px-4 sm:px-6 py-4 bg-blue-50 border-b border-blue-100">
                <div className="flex items-center gap-2">
                    <SoftIcon name="docCheck" className="w-7 h-7 flex-shrink-0" />
                    <h3 className="text-lg font-bold text-neutral-800">{t('rental:details.rentalTerms')}</h3>
                </div>
            </div>

            <div className="p-4 sm:p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <TermItem icon="calendar" label={t('rental:details.rentPeriod')}>{rentPeriodLabel}</TermItem>

                    {property.securityDeposit != null && property.securityDeposit > 0 && (
                        <TermItem icon="lock" label={t('rental:details.securityDeposit')}>
                            {currencySymbol}{new Intl.NumberFormat('de-DE').format(property.securityDeposit)}
                        </TermItem>
                    )}

                    {(property.minimumLeaseDuration || property.maximumLeaseDuration) && (
                        <TermItem
                            icon="clock"
                            label={isDaily
                                ? t('rental:details.stayDuration', 'Stay Duration')
                                : isWeekly
                                    ? t('rental:details.stayDurationWeeks', 'Stay Duration')
                                    : t('rental:details.leaseDuration')}
                        >
                            {t(lease.key, lease.values)}
                        </TermItem>
                    )}

                    {isDaily && <StayTerms property={property} currencySymbol={currencySymbol} />}

                    <TermItem icon="calendar" label={t('rental:details.availableFrom')}>
                        {laterDate ? laterDate.toLocaleDateString('en-GB') : t('rental:details.immediately')}
                    </TermItem>

                    {property.maxOccupants != null && property.maxOccupants > 0 && (
                        <TermItem icon="users" label={t('rental:details.maxOccupants')}>
                            {t('rental:details.occupants', { count: property.maxOccupants })}
                        </TermItem>
                    )}

                    <IncludedTerm icon="bolt" label={t('rental:details.utilitiesIncluded')} included={property.utilitiesIncluded} />
                    <IncludedTerm icon="globe" label={t('rental:details.internetIncluded')} included={property.internetIncluded} />

                    {isDaily && <StayExtras property={property} />}
                </div>

                {requirements.length > 0 && <TenantRequirements requirements={requirements} isDaily={isDaily} />}
            </div>
        </div>
    );
};

export default RentalTermsSection;
