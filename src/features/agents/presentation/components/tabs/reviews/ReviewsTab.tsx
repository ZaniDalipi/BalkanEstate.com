import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent, Property } from '@/types';
import AgentReviewForm from '@/components/shared/AgentReviewForm';
import { SoftIcon } from '@/src/shared/illustrations';
import ReviewsSummary from './ReviewsSummary';
import ReviewCard from './ReviewCard';

interface Props {
  agent: Agent;
  reviewCount: number;
  firstName: string;
  canWriteReview: boolean;
  showReviewForm: boolean;
  setShowReviewForm: (show: boolean) => void;
  activeListings: Property[];
  onContactAgent: () => void;
}

/** The rating, the review form for signed-in visitors, and the latest five reviews. */
const ReviewsTab: React.FC<Props> = ({
  agent, reviewCount, firstName, canWriteReview, showReviewForm, setShowReviewForm, activeListings, onContactAgent,
}) => {
  const { t } = useTranslation(['agents']);
  const testimonials = agent.testimonials ?? [];
  return (
    <div className="space-y-8">
      <ReviewsSummary
        rating={agent.rating}
        reviewCount={reviewCount}
        firstName={firstName}
        canWriteReview={canWriteReview}
        showReviewForm={showReviewForm}
        onWriteReview={() => setShowReviewForm(true)}
      />
      {showReviewForm && canWriteReview && (
        <div className="mb-8">
          <AgentReviewForm
            agentId={agent.id}
            agentName={agent.name}
            agentProperties={activeListings}
            onContactAgent={onContactAgent}
            onReviewSubmitted={() => {
              setShowReviewForm(false);
              window.location.reload();
            }}
          />
        </div>
      )}
      {testimonials.length > 0 ? (
        <div className="space-y-6">
          {testimonials.slice(0, 5).map((testimonial, index) => <ReviewCard key={index} testimonial={testimonial} />)}
        </div>
      ) : (
        <div className="text-center py-12">
          <SoftIcon name="star" className="block w-16 h-16 mx-auto mb-4" />
          <p className="text-gray-600 text-lg mb-2">{t('profilePage.reviewsTab.noReviews')}</p>
          <p className="text-gray-500">{t('profilePage.reviewsTab.beFirstToReview', { name: firstName })}</p>
        </div>
      )}
    </div>
  );
};

export default ReviewsTab;
