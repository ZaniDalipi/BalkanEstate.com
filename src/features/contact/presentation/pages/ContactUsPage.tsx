/**
 * The contact page: the form (see useContactRequest) beside the ways to reach us.
 */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { LegalFooter } from '@/src/features/legal';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { SEO } from '@/src/shared/components/seo';
import DraftRestoredNotice from '@/src/shared/components/ui/DraftRestoredNotice';
import FormLeaveGuard from '@/src/shared/components/forms/FormLeaveGuard';
import ContactForm from '../components/ContactForm';
import ContactSuccess from '../components/ContactSuccess';
import ContactInfoCard from '../components/ContactInfoCard';
import QuickHelpCard from '../components/QuickHelpCard';
import MessagingAppCards from '../components/MessagingAppCards';
import { useContactRequest } from '../hooks/useContactRequest';

// Inline SVG icon to avoid importing the full icon set
const ArrowLeftIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
  </svg>
);

const ContactUsPage: React.FC = () => {
  const { t } = useTranslation(['contact', 'common']);
  const { form, isAdImageUploading, onAdImageSelect, onAdImageClear, onSubmit } = useContactRequest();

  return (
    <div className="liquid-glass-bg min-h-screen flex flex-col">
      <SEO
        title={t('contact:seo.title', 'Contact Us')}
        description={t('contact:seo.description', 'Contact BalkanEstateAI support, report a listing, or ask about advertising and agency plans.')}
      />
      <div className="flex-1">
        <div className="max-w-6xl mx-auto px-4 py-8 sm:py-12">
          {/* Back Button */}
          <button
            onClick={() => navigate(paths.home())}
            className="flex items-center gap-2 text-neutral-600 hover:text-primary active:text-primary/80 transition-colors mb-6 py-2 -ml-2 pl-2 pr-3 rounded-lg min-h-[44px]"
          >
            <ArrowLeftIcon className="w-5 h-5" />
            <span className="font-medium">{t('common:back', 'Back')}</span>
          </button>

          {/* Page Header */}
          <div className="text-center mb-10">
            <h1 className="text-3xl sm:text-4xl font-bold text-neutral-900 mb-3 landscape:text-2xl">
              {t('contact:title', 'Contact Us')}
            </h1>
            <p className="text-neutral-600 max-w-lg mx-auto text-base sm:text-lg">
              {t(
                'contact:subtitle',
                'Have a question or need help? We\'d love to hear from you. Send us a message and we\'ll respond as soon as possible.'
              )}
            </p>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8">
            {/* Contact Form - spans 3 cols */}
            <div className="lg:col-span-3">
              <div className="glass-panel p-6 sm:p-8">
                <h2 className="text-xl font-semibold text-neutral-900 mb-6">
                  {t('contact:form.heading', 'Send us a Message')}
                </h2>
                {form.isSuccess ? (
                  <ContactSuccess onReset={form.reset} />
                ) : (
                  <>
                    <FormLeaveGuard {...form.leaveGuard} />
                    <DraftRestoredNotice savedAt={form.draftSavedAt} onDiscard={form.discardDraft} className="mb-6" />
                    <ContactForm
                      formData={form.formData}
                      errors={form.errors}
                      isSubmitting={form.isSubmitting}
                      submitError={form.submitError}
                      onChange={form.handleChange}
                      onPhoneChange={form.handlePhoneChange}
                      onSubmit={onSubmit}
                      onAdImageSelect={onAdImageSelect}
                      onAdImageClear={onAdImageClear}
                      isAdImageUploading={isAdImageUploading}
                    />
                  </>
                )}
              </div>
            </div>

            {/* Contact Info Sidebar - spans 2 cols */}
            <div className="lg:col-span-2 space-y-6">
              <ContactInfoCard />
              <QuickHelpCard />
              <MessagingAppCards />
            </div>
          </div>
        </div>
      </div>

      <LegalFooter />
    </div>
  );
};

export default ContactUsPage;
