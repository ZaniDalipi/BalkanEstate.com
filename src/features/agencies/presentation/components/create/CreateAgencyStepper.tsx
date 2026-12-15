import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

/** The four steps, the ones reached highlighted. */
const CreateAgencyStepper: React.FC<{ currentStep: number }> = ({ currentStep }) => {
  const { t } = useTranslation(['agencies', 'common', 'modals']);
  const stepInfo = [
    { number: 1, title: t('create.steps.basic', 'Basic Info'), icon: 'building' as SoftIconName },
    { number: 2, title: t('create.steps.location', 'Location'), icon: 'pin' as SoftIconName },
    { number: 3, title: t('create.steps.contact', 'Contact'), icon: 'phone' as SoftIconName },
    { number: 4, title: t('create.steps.details', 'Details'), icon: 'clock' as SoftIconName },
  ];
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
      <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 border border-neutral-100">
        <div className="flex items-center justify-between">
          {stepInfo.map((step, index) => (
            <React.Fragment key={step.number}>
              <div className="flex flex-col items-center">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                    currentStep >= step.number
                      ? 'bg-white ring-2 ring-amber-500 shadow-lg'
                      : 'bg-neutral-100'
                  }`}
                >
                  <SoftIcon name={step.icon} className={`w-9 h-9 ${currentStep >= step.number ? '' : 'grayscale opacity-50'}`} />
                </div>
                <span className={`mt-2 text-xs sm:text-sm font-medium ${
                  currentStep >= step.number ? 'text-amber-600' : 'text-neutral-400'
                }`}>
                  {step.title}
                </span>
              </div>
              {index < stepInfo.length - 1 && (
                <div className={`flex-1 h-1 mx-2 rounded-full transition-all duration-300 ${
                  currentStep > step.number ? 'bg-amber-500' : 'bg-neutral-200'
                }`} />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CreateAgencyStepper;
