// NeighborhoodInsights Component
// AI-powered neighborhood information for properties

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import WithPlanNumbers from '@/src/features/pricing/components/WithPlanNumbers';
import { amountText } from '@/src/features/pricing/domain/planNumbers';
import i18n from 'i18next';
import { useAppContext } from '../../../context/AppContext';
import { StarIcon } from '../../../constants';
import { parseMarkdown } from '../../utils/markdown';
import { createSanitizedMarkup } from '../../shared/utils/sanitize';
import { validateCoordinates } from '../../shared/utils/validation';
import { apiRequest } from '../../shared/api';
import { LimitNotice } from '@/src/features/usage';
import { usageKeys } from '@/src/shared/query/queryKeys';
import { useQueryClient } from '@tanstack/react-query';
import { SoftIcon } from '@/src/shared/illustrations';

// Map language codes to full language names for AI prompt
const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  sq: 'Albanian',
  mk: 'Macedonian',
  sr: 'Serbian',
  hr: 'Croatian',
  sl: 'Slovenian',
  bs: 'Bosnian',
  me: 'Montenegrin',
  bg: 'Bulgarian',
  ro: 'Romanian',
  el: 'Greek',
  tr: 'Turkish',
  de: 'German',
  it: 'Italian',
  fr: 'French',
};

interface NeighborhoodInsightsProps {
  lat: number;
  lng: number;
  address: string;
  city: string;
  country: string;
}

/**
 * NeighborhoodInsights Component
 *
 * Displays AI-generated insights about the property's neighborhood including:
 * - Nearby schools
 * - Parks and recreation
 * - Public transportation
 * - Local amenities
 *
 * Features:
 * - Requires authentication
 * - Monthly amount from the plan; when it is used up, when new ones start and how to get more
 * - Powered by AI
 */
export const NeighborhoodInsights: React.FC<NeighborhoodInsightsProps> = ({
  lat,
  lng,
  address,
  city,
  country,
}) => {
  const { t } = useTranslation(['property']);
  const { state, dispatch } = useAppContext();
  const [insights, setInsights] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRequested, setIsRequested] = useState(false);
  const [usage, setUsage] = useState<{
    used: number;
    limit: number;
    remaining: number;
  } | null>(null);
  const [usedUp, setUsedUp] = useState<{ allowed: number; renewsAt: string | null; proHelps: boolean } | null>(null);
  const queryClient = useQueryClient();

  const fetchInsights = async () => {
    // Check authentication
    if (!state.isAuthenticated || !state.currentUser) {
      dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true } });
      return;
    }

    // Boundary validation: don't spend a request when coordinates are missing
    // or invalid — the AI report relies on a real location.
    const coordCheck = validateCoordinates(lat, lng);
    if (!coordCheck.isValid) {
      setIsRequested(true);
      setLoading(false);
      setError(
        t(
          'neighborhood.coordinatesUnavailable',
          "Location data isn't available for this property yet, so we can't generate insights."
        )
      );
      return;
    }

    setIsRequested(true);
    setLoading(true);
    setError(null);
    setUsedUp(null);

    try {
      // Get current language for AI response
      const currentLang = i18n.language?.split('-')[0] || 'en';
      const languageName = LANGUAGE_NAMES[currentLang] || 'English';

      const data = await apiRequest<any>('/neighborhood-insights', {
        method: 'POST',
        body: { lat, lng, address, city, country, language: languageName },
        requiresAuth: true,
      });

      setInsights(data.insights);
      setUsage(data.usage);
    } catch (err: any) {
      if (err.statusCode === 429) {
        // Only the plan's monthly limit comes with numbers; the other 429 is "too many requests at once".
        const { limit, resetDate, isSubscribed } = err.details ?? {};
        if (typeof limit === 'number') setUsedUp({ allowed: limit, renewsAt: resetDate ?? null, proHelps: !isSubscribed });
        else setError(t('neighborhood.tooManyRequests', 'Too many requests at once. Wait a minute, then try again.'));
      } else if (err.statusCode === 503) {
        setError(t('neighborhood.serviceUnavailable', 'AI service is temporarily unavailable. Please try again later.'));
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(t('property:ui.neighborhoodInsights.anUnknownErrorOccurred', 'An unknown error occurred.'));
      }
    } finally {
      setLoading(false);
      void queryClient.invalidateQueries({ queryKey: usageKeys.mine() });
    }
  };

  const renderContent = () => {
    if (!isRequested) {
      const isAuthenticated = state.isAuthenticated && state.currentUser;
      return (
        <div className="text-center py-1 sm:py-2">
          {/* AI hero badge */}
          <h4 className="text-base sm:text-lg font-bold text-neutral-800">
            {t('neighborhood.aiTeaserTitle', 'Want to know more about this property?')}
          </h4>
          <p className="text-sm text-neutral-600 mt-1.5 mb-4 max-w-md mx-auto leading-relaxed">
            {t(
              'neighborhood.aiTeaserSubtitle',
              'Let our AI generate a detailed neighborhood report — nearby schools, transport, parks, shops and local amenities — in just seconds.'
            )}
          </p>
          {!isAuthenticated && (
            <p className="text-xs sm:text-sm text-amber-600 mb-4 font-semibold">
              <SoftIcon name="lock" className="inline-block w-4 h-4 mr-1 align-[-3px]" /><WithPlanNumbers>{({ free, pro }) => t('neighborhood.loginRequired', { free: amountText(free.aiInsights), pro: amountText(pro.aiInsights) })}</WithPlanNumbers>
            </p>
          )}
          <button
            onClick={fetchInsights}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white font-bold rounded-xl shadow-md hover:shadow-lg  active:translate-y-0 transition-all duration-200 w-full sm:w-auto motion-reduce:transform-none motion-reduce:transition-none"
          >
            <StarIcon className="w-5 h-5" />
            {isAuthenticated ? t('neighborhood.generateInsights') : t('neighborhood.loginAndGenerate')}
          </button>
        </div>
      );
    }

    if (loading) {
      return (
        <div className="p-6 bg-primary-light/50 rounded-lg ">
          <div className="h-4 bg-primary/20 rounded w-3/4 mb-4"></div>
          <div className="h-3 bg-primary/20 rounded w-full mb-2"></div>
          <div className="h-3 bg-primary/20 rounded w-full mb-2"></div>
          <div className="h-3 bg-primary/20 rounded w-5/6"></div>
        </div>
      );
    }

    if (usedUp) return <LimitNotice name="ai_insights" {...usedUp} />;

    if (error) {
      return (
        <div role="alert" className="p-4 bg-red-50 text-red-700 rounded-lg border border-red-200">
          <p className="text-center">
            <strong>{error}</strong>
          </p>
          <div className="text-center">
            <button onClick={fetchInsights} className="mt-1 min-h-[44px] px-4 text-sm font-semibold underline">
              {t('neighborhood.tryAgain')}
            </button>
          </div>
        </div>
      );
    }

    if (insights) {
      return (
        <>
          <div
            className="prose prose-sm max-w-none text-neutral-700 space-y-3 animate-fade-in"
            dangerouslySetInnerHTML={createSanitizedMarkup(parseMarkdown(insights))}
          />
          {usage && usage.remaining !== undefined && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-800 text-center">
                {usage.limit === -1 || usage.remaining === -1
                  ? t('neighborhood.unlimitedInsights', 'Unlimited insights available with your plan')
                  : t('neighborhood.remainingInfo', { remaining: usage.remaining, limit: usage.limit })
                }
              </p>
            </div>
          )}
        </>
      );
    }

    return null;
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-lg border border-neutral-200">
      <div className="flex items-center mb-4">
        <SoftIcon name="pin" className="flex-shrink-0 w-8 h-8 mr-3" />
        <h3 className="text-lg sm:text-xl font-bold text-neutral-800">{t('neighborhood.title')}</h3>
      </div>
      {renderContent()}
    </div>
  );
};
