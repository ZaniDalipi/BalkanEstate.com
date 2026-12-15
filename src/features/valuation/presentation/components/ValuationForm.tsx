import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import type { ValuationInput } from '../../domain/valuation';
import { canSubmitValuation, toValuationInput } from '../../domain/valuationForm';
import { useValuationForm } from '../hooks/useValuationForm';
import { useLocationSearch } from '../hooks/useLocationSearch';
import LocationSearch from './valuationForm/LocationSearch';
import PropertyTypePicker from './valuationForm/PropertyTypePicker';
import PropertyDetails from './valuationForm/PropertyDetails';
import ConditionPicker from './valuationForm/ConditionPicker';
import AdvancedOptions from './valuationForm/AdvancedOptions';

interface ValuationFormProps {
  onSubmit: (data: ValuationInput) => void;
  isLoading?: boolean;
}

/** Everything the valuation needs: place, type, size and rooms, then optional details. */
const ValuationForm: React.FC<ValuationFormProps> = ({ onSubmit, isLoading = false }) => {
  const { t, i18n } = useTranslation(['valuation', 'common']);
  const { values, set, setPlace } = useValuationForm();
  const [showAdvanced, setShowAdvanced] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const search = useLocationSearch(formRef, setPlace);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitValuation(values)) return;
    onSubmit(toValuationInput(values, i18n.language));
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-8">
      {/* Section 1: Location */}
      <LocationSearch search={search} city={values.city} country={values.country} />

      {/* Section 2: Property Type */}
      <PropertyTypePicker value={values.propertyType} onChange={type => set('propertyType', type)} />

      {/* Section 3: Property Details */}
      <PropertyDetails values={values} set={set} />

      {/* Section 4: Condition */}
      <ConditionPicker value={values.condition} onChange={condition => set('condition', condition)} />

      {/* Advanced Options Toggle */}
      <button
        type="button"
        onClick={() => setShowAdvanced(!showAdvanced)}
        className="flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80 transition-colors group"
      >
        <div className={`w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center transition-transform ${showAdvanced ? 'rotate-180' : ''}`}>
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
        {showAdvanced ? t('valuation:form.hideAdvanced') : t('valuation:form.showAdvanced')}
      </button>

      {/* Advanced Options */}
      <AnimatePresence>
        {showAdvanced && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-6 overflow-hidden"
          >
            <AdvancedOptions values={values} set={set} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading || !canSubmitValuation(values)}
        className="w-full py-4 px-6 bg-gradient-to-r from-primary to-primary/90 text-white font-bold text-lg rounded-2xl shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:from-primary/95 hover:to-primary/85 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none transition-all flex items-center justify-center gap-3 relative overflow-hidden group"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-700" />
        {isLoading ? (
          <>
            <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin" />
            <span>{t('valuation:form.calculating')}</span>
          </>
        ) : (
          <>
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
            <span>{t('valuation:form.getValuation')}</span>
          </>
        )}
      </button>

      {/* Disclaimer */}
      <p className="text-center text-xs text-neutral-400">
        {t('valuation:form.disclaimer')}
      </p>
    </form>
  );
};

export default ValuationForm;
