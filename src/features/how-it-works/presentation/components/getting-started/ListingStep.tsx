import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import CheckIcon from '../CheckIcon';

/** Getting started, step 5: creating a listing. */
const ListingStep: React.FC = () => {
  const { t } = useTranslation(['howItWorks']);
  return (
    <>
      {/* Step 5: Creating a Listing */}
      <div className="mb-12">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-cyan-500 text-white rounded-full flex items-center justify-center font-bold">5</div>
          <h3 className="text-2xl font-bold text-neutral-800">{t('howItWorks:gettingStarted.createListing.title')}</h3>
        </div>

        <div className="bg-neutral-50 rounded-2xl p-8 border border-neutral-200">
          <div className="grid md:grid-cols-5 gap-4 mb-8">
            {[
              { step: '1', title: t('howItWorks:gettingStarted.createListing.steps.step1.title'), desc: t('howItWorks:gettingStarted.createListing.steps.step1.desc') },
              { step: '2', title: t('howItWorks:gettingStarted.createListing.steps.step2.title'), desc: t('howItWorks:gettingStarted.createListing.steps.step2.desc') },
              { step: '3', title: t('howItWorks:gettingStarted.createListing.steps.step3.title'), desc: t('howItWorks:gettingStarted.createListing.steps.step3.desc') },
              { step: '4', title: t('howItWorks:gettingStarted.createListing.steps.step4.title'), desc: t('howItWorks:gettingStarted.createListing.steps.step4.desc') },
              { step: '5', title: t('howItWorks:gettingStarted.createListing.steps.step5.title'), desc: t('howItWorks:gettingStarted.createListing.steps.step5.desc') },
            ].map((item, idx) => (
              <React.Fragment key={item.step}>
                <div className="text-center">
                  <div className="w-12 h-12 bg-cyan-500 text-white rounded-full flex items-center justify-center mx-auto mb-2 font-bold">
                    {item.step}
                  </div>
                  <h4 className="font-semibold text-neutral-800 text-sm">{item.title}</h4>
                  <p className="text-xs text-neutral-500">{item.desc}</p>
                </div>
                {idx < 4 && (
                  <div className="hidden md:flex items-center justify-center text-cyan-300 text-xl">→</div>
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl p-5 border border-neutral-200">
              <h4 className="font-semibold text-neutral-800 mb-3 flex items-center gap-2">
                <SoftIcon name="camera" className="w-6 h-6" />
                {t('howItWorks:gettingStarted.createListing.photoTips.title')}
              </h4>
              <ul className="text-sm text-neutral-600 space-y-2">
                <li className="flex items-start gap-2">
                  <CheckIcon className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                  <span>{t('howItWorks:gettingStarted.createListing.photoTips.tip1')}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckIcon className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                  <span>{t('howItWorks:gettingStarted.createListing.photoTips.tip2')}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckIcon className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                  <span>{t('howItWorks:gettingStarted.createListing.photoTips.tip3')}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckIcon className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                  <span>{t('howItWorks:gettingStarted.createListing.photoTips.tip4')}</span>
                </li>
              </ul>
            </div>

            <div className="bg-white rounded-xl p-5 border border-neutral-200">
              <h4 className="font-semibold text-neutral-800 mb-3 flex items-center gap-2">
                <SoftIcon name="clipboard" className="w-6 h-6" />
                {t('howItWorks:gettingStarted.createListing.descriptionTips.title')}
              </h4>
              <ul className="text-sm text-neutral-600 space-y-2">
                <li className="flex items-start gap-2">
                  <CheckIcon className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                  <span>{t('howItWorks:gettingStarted.createListing.descriptionTips.tip1')}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckIcon className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                  <span>{t('howItWorks:gettingStarted.createListing.descriptionTips.tip2')}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckIcon className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                  <span>{t('howItWorks:gettingStarted.createListing.descriptionTips.tip3')}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckIcon className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                  <span>{t('howItWorks:gettingStarted.createListing.descriptionTips.tip4')}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

    </>
  );
};

export default ListingStep;
