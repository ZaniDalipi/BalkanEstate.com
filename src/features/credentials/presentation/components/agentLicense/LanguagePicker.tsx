import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { AGENT_LANGUAGES } from '../../../domain/agentLicenseForm';
import type { AgentLicenseForm } from '../../hooks/useAgentLicenseForm';
import { LABEL_CLS } from './ModalField';

/** The languages the new agent speaks, as toggles. */
const LanguagePicker: React.FC<{ form: AgentLicenseForm }> = ({ form }) => {
  const { t } = useTranslation(['modals']);
  return (
    <div className="space-y-2.5" role="group" aria-label={t('modals:agentLicense.languagesSpoken')}>
      <span className={LABEL_CLS}>
        <Globe className="w-3 h-3" />
        {t('modals:agentLicense.languagesSpoken')}
      </span>
      <div className="flex flex-wrap gap-1.5">
        {AGENT_LANGUAGES.map(lang => {
          const on = form.input.languages.includes(lang);
          return (
            <button
              key={lang}
              type="button"
              aria-pressed={on}
              onClick={() => form.toggleLanguage(lang)}
              disabled={form.isSubmitting}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border capitalize transition-all disabled:opacity-50 ${
                on ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300 hover:text-gray-700'
              }`}
            >
              {lang}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-gray-400">{t('modals:agentLicense.selectLanguages')}</p>
    </div>
  );
};

export default LanguagePicker;
