import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Testimonial } from '@/src/shared/types/models';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import StarRating from '@/src/shared/components/ui/StarRating';
import DefaultAvatar from '@/src/shared/components/avatar/DefaultAvatar';

/** One review: who wrote it, when, the stars and the words. */
const ReviewCard: React.FC<{ testimonial: Testimonial }> = ({ testimonial }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-blue-300 transition-colors">
        <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0">
                    {testimonial.userId?.avatarUrl ? (
                        <img
                            src={optimizeImageUrl(testimonial.userId.avatarUrl, { width: 128 }) || testimonial.userId.avatarUrl}
                            alt={testimonial.userId.name || testimonial.clientName}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <DefaultAvatar gender={testimonial.userId?.gender} seed={testimonial.userId?.id || testimonial.userId?.name || testimonial.clientName || 'user'} avatarOptions={testimonial.userId?.avatarOptions} show3d />
                    )}
                </div>
                <div>
                    <p className="font-bold text-gray-900">{testimonial.userId?.name || testimonial.clientName || t('agents:ui.agentProfileTabs.anonymous', 'Anonymous')}</p>
                    <p className="text-sm text-gray-600">{t('agents:ui.agentProfileTabs.verifiedBuyer', 'Verified Buyer •')} {testimonial.rating}.0</p>
                </div>
            </div>
            <div className="text-right">
                <div className="text-gray-500 text-sm">
                    {testimonial.createdAt ? new Date(testimonial.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                    }) : t('agents:ui.agentProfileTabs.recently', 'Recently')}
                </div>
                <StarRating rating={testimonial.rating || 0} />
            </div>
        </div>
        <p className="text-gray-700 text-lg italic mb-4">"{testimonial.quote}"</p>
    </div>
  );
};

export default ReviewCard;
