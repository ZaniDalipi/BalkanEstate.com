import React from 'react';
import { useTranslation } from 'react-i18next';
import StarRating from '@/components/shared/StarRating';

interface Props {
  rating?: number;
  reviewCount: number;
  firstName: string;
  canWriteReview: boolean;
  showReviewForm: boolean;
  onWriteReview: () => void;
}

/** The agent's average rating, how many reviews it rests on, and "write a review". */
const ReviewsSummary: React.FC<Props> = ({ rating, reviewCount, firstName, canWriteReview, showReviewForm, onWriteReview }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
                <div className="text-5xl font-bold text-gray-900 mb-2">
                    {rating ? rating.toFixed(1) : '0.0'}
                    <span className="text-2xl text-gray-600 ml-2">/ 5.0</span>
                </div>
                <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
                    <StarRating rating={rating || 0} />
                    <span className="text-gray-600">({reviewCount} {t('profilePage.reviewsTab.verifiedReviews')})</span>
                </div>
                <p className="text-gray-700">
                    {rating && rating >= 4.5
                        ? t('profilePage.reviewsTab.ratedTopPerformer', '{{name}} is rated as a Top Performer Agent', { name: firstName })
                        : t('profilePage.reviewsTab.ratedReliable', '{{name}} is rated as a Reliable Agent', { name: firstName })}
                </p>
            </div>

            {canWriteReview && !showReviewForm && (
                <button
                    onClick={onWriteReview}
                    className="bg-white border-2 border-blue-600 text-blue-600 hover:bg-blue-50 px-8 py-3 rounded-xl font-semibold transition-colors shadow-sm hover:shadow-md"
                >
                    {t('profilePage.reviewsTab.writeReview')}
                </button>
            )}
        </div>
    </div>
  );
};

export default ReviewsSummary;
