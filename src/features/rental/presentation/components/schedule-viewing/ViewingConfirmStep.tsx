import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import type { ScheduleViewingState } from '../../hooks/schedule-viewing/useScheduleViewing';

/** Step 3: everything once more before sending. */
const ViewingConfirmStep: React.FC<{ v: ScheduleViewingState }> = ({ v }) => {
    const { t, property, location, formattedDate, selectedTime, name, email, phone, message } = v;
    return (
        <div className="space-y-4">
            <h3 className="text-sm font-bold text-neutral-800">
                {t('rental:viewing.confirmDetails', 'Confirm your viewing request')}
            </h3>

            {/* Property summary */}
            <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg border border-blue-100">
                {property.imageUrl && (
                    <img src={optimizeImageUrl(property.imageUrl, { width: 128 }) || property.imageUrl} alt="" className="w-14 h-14 rounded-lg object-cover flex-shrink-0" />
                )}
                <div className="min-w-0">
                    <p className="text-sm font-semibold text-neutral-800 truncate">{property.title || `${property.propertyType} in ${property.city}`}</p>
                    <p className="text-xs text-neutral-500 truncate">{location}</p>
                </div>
            </div>

            {/* Details Card */}
            <div className="bg-neutral-50 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-3">
                    <SoftIcon name="calendar" className="w-10 h-10 flex-shrink-0" />
                    <div>
                        <p className="text-sm font-bold text-neutral-800">{formattedDate}</p>
                        <p className="text-xs text-neutral-500">{t('rental:viewing.at', 'at')} {selectedTime}</p>
                    </div>
                </div>
                <div className="border-t border-neutral-200 pt-3 space-y-2">
                    <div className="flex items-center gap-2 text-xs">
                        <SoftIcon name="user" className="w-5 h-5 flex-shrink-0" />
                        <span className="text-neutral-700 font-medium">{name}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                        <SoftIcon name="envelope" className="w-5 h-5 flex-shrink-0" />
                        <span className="text-neutral-700">{email}</span>
                    </div>
                    {phone && (
                        <div className="flex items-center gap-2 text-xs">
                            <SoftIcon name="phone" className="w-5 h-5 flex-shrink-0" />
                            <span className="text-neutral-700">{phone}</span>
                        </div>
                    )}
                </div>
                {message && (
                    <div className="border-t border-neutral-200 pt-3">
                        <p className="text-xs text-neutral-500 italic">"{message}"</p>
                    </div>
                )}
            </div>

            <p className="text-[11px] text-neutral-400 text-center">
                {t('rental:viewing.confirmNote', 'A confirmation email will be sent to your email address.')}
            </p>
        </div>
    );
};

export default ViewingConfirmStep;
