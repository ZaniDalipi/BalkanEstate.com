import React from 'react';
import { useTranslation } from 'react-i18next';

/** The frequently asked questions. */
const HowItWorksFaq: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  return (
    <>
      {/* FAQ Section */}
      <div className="max-w-4xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold text-neutral-800 mb-8 text-center">{t('howItWorks:faq.title')}</h2>
        <div className="space-y-4">
          {[
            {
              q: t('howItWorks:faq.q1.question'),
              a: t('howItWorks:faq.q1.answer'),
            },
            {
              q: t('howItWorks:faq.q2.question'),
              a: t('howItWorks:faq.q2.answer'),
            },
            {
              q: t('howItWorks:faq.q3.question'),
              a: t('howItWorks:faq.q3.answer'),
            },
            {
              q: t('howItWorks:faq.q4.question'),
              a: t('howItWorks:faq.q4.answer'),
            },
            {
              q: t('howItWorks:faq.q5.question'),
              a: t('howItWorks:faq.q5.answer'),
            },
          ].map((faq, idx) => (
            <details key={idx} className="bg-white rounded-xl border border-neutral-200 group">
              <summary className="flex items-center justify-between p-5 cursor-pointer font-medium text-neutral-800 hover:bg-neutral-50 rounded-xl">
                {faq.q}
                <span className="ml-4 flex-shrink-0 text-neutral-400 group-open:rotate-180 transition-transform">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </span>
              </summary>
              <div className="px-5 pb-5 text-neutral-600">
                {faq.a}
              </div>
            </details>
          ))}
        </div>
      </div>
    </>
  );
};

export default HowItWorksFaq;
