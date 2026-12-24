import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDownIcon, ChevronUpIcon } from '@/src/shared/icons';

const QUESTIONS = ['findAgent', 'pickAgent', 'contactAgent', 'leaveReview', 'agentVsBroker'] as const;

const AgentsFaq: React.FC = () => {
  const { t } = useTranslation('agents');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const faqs = QUESTIONS.map((key) => ({
    question: t(`faq.questions.${key}.question`),
    answer: t(`faq.questions.${key}.answer`),
  }));

  return (
    <div className="bg-gradient-to-br from-neutral-800 to-neutral-900 rounded-xl p-6 sm:p-8 md:p-12 text-white mb-12 sm:mb-16">
      <h2 className="text-2xl sm:text-3xl font-bold mb-6 sm:mb-8 text-center">{t('agents:faq.title')}</h2>
      <div className="max-w-3xl mx-auto space-y-3 sm:space-y-4">
        {faqs.map((faq, index) => (
          <div
            key={index}
            className="bg-white/10 backdrop-blur-sm rounded-lg overflow-hidden hover:bg-white/15 transition-colors"
          >
            <button
                aria-expanded={expandedFaq === index}
              onClick={() => setExpandedFaq(expandedFaq === index ? null : index)}
              className="w-full px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between text-left"
            >
              <span className="font-medium text-sm sm:text-lg">{faq.question}</span>
              {expandedFaq === index ? (
                <ChevronUpIcon className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
              ) : (
                <ChevronDownIcon className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
              )}
            </button>
            {expandedFaq === index && (
              <div className="px-4 sm:px-6 pb-3 sm:pb-4 text-white/80 text-xs sm:text-sm">
                {faq.answer}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default AgentsFaq;
