import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/context/AppContext';
import { PhoneIcon } from '@/constants';
import { HERO_IMAGES } from '@/config/mediaConfig';
import { apiRequest } from '@/src/shared/api';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';

const EMPTY = { email: '', phone: '', location: '', propertyDescription: '' };

/** "Let an agent contact you": sends a request to the team. */
const AgentContactForm: React.FC = () => {
  const { t } = useTranslation(['agents', 'common']);
  const { dispatch } = useAppContext();
  const [contactForm, setContactForm] = useState(EMPTY);
  const request = useMutation({
    mutationFn: (body: typeof EMPTY) => apiRequest('/agent-requests', { method: 'POST', body }),
    onSuccess: () => setContactForm(EMPTY),
    onError: () =>
      dispatch({
        type: 'SHOW_ALERT',
        payload: {
          type: 'error',
          title: t('common:error', 'Error'),
          message: t('common:errors.genericError', 'An error occurred. Please try again later.'),
        },
      }),
  });
  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    request.mutate(contactForm);
  };

  return (
    <div className="relative rounded-xl overflow-hidden mb-12 sm:mb-16 shadow-lg" style={{
      backgroundImage: `url(${HERO_IMAGES.agentsHero.src})`,
      backgroundPosition: 'center',
      backgroundSize: 'cover'
    }}>
      <div className="absolute inset-0 bg-gradient-to-r from-neutral-900/80 to-neutral-900/70"></div>
      <div className="relative w-full px-4 sm:px-8 py-8 sm:py-12">
        <div className="text-center mb-6 sm:mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2 sm:mb-3">{t('agents:contact.title')}</h2>
          <p className="text-white/90 text-sm sm:text-lg">
            {t('agents:contact.subtitle')}
          </p>
        </div>

        {request.isSuccess ? (
          <div className="bg-green-50 border-2 border-green-500 rounded-lg p-4 sm:p-6 text-center max-w-2xl mx-auto">
            <div className="text-green-600 text-4xl sm:text-5xl mb-2 sm:mb-3">✓</div>
            <h3 className="text-xl sm:text-2xl font-bold text-green-900 mb-1 sm:mb-2">{t('agents:contact.successTitle')}</h3>
            <p className="text-green-800 text-sm sm:text-base">
              {t('agents:contact.successMessage')}
            </p>
          </div>
        ) : (
          <form onSubmit={handleContactSubmit} className="bg-white rounded-lg shadow-md p-4 sm:p-6 md:p-8 max-w-2xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 mb-3 sm:mb-4">
              <div>
                <label htmlFor="email" className="block text-xs sm:text-sm font-semibold text-neutral-700 mb-1 sm:mb-2">
                  {t('agents:contact.emailLabel')}
                </label>
                <input
                  type="email"
                  id="email"
                  required
                  value={contactForm.email}
                  onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm sm:text-base"
                  placeholder={t('agents:contact.emailPlaceholder')}
                />
              </div>
              <div>
                <label htmlFor="phone" className="block text-xs sm:text-sm font-semibold text-neutral-700 mb-1 sm:mb-2">
                  {t('agents:contact.phoneLabel')}
                </label>
                <PhoneInput
                  id="phone"
                  value={contactForm.phone}
                  onChange={(v) => setContactForm({ ...contactForm, phone: v })}
                  required
                />
              </div>
            </div>

            <div className="mb-3 sm:mb-4">
              <label htmlFor="location" className="block text-xs sm:text-sm font-semibold text-neutral-700 mb-1 sm:mb-2">
                {t('agents:contact.locationLabel')}
              </label>
              <input
                type="text"
                id="location"
                required
                value={contactForm.location}
                onChange={(e) => setContactForm({ ...contactForm, location: e.target.value })}
                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm sm:text-base"
                placeholder={t('agents:contact.locationPlaceholder')}
              />
            </div>

            <div className="mb-4 sm:mb-6">
              <label htmlFor="propertyDescription" className="block text-xs sm:text-sm font-semibold text-neutral-700 mb-1 sm:mb-2">
                {t('agents:contact.propertyDescriptionLabel')}
              </label>
              <textarea
                id="propertyDescription"
                required
                rows={3}
                value={contactForm.propertyDescription}
                onChange={(e) => setContactForm({ ...contactForm, propertyDescription: e.target.value })}
                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none text-sm sm:text-base"
                placeholder={t('agents:contact.propertyDescriptionPlaceholder')}
              />
            </div>

            <button
              type="submit"
              data-track="ask_agent"
              disabled={request.isPending}
              className="w-full bg-primary text-white px-6 sm:px-8 py-3 sm:py-4 rounded-md font-bold text-sm sm:text-lg hover:bg-primary-dark transition-colors flex items-center justify-center gap-1 sm:gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {request.isPending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-b-2 border-white"></div>
                  {t('agents:contact.submitting')}
                </>
              ) : (
                <>
                  <PhoneIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                  {t('agents:contact.submitButton')}
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AgentContactForm;
