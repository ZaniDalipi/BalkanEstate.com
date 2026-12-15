import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AgentForm } from '../../../domain/agentProfileForm';
import { PLAIN_INPUT } from '../profileStyles';

interface Props {
  specializations: string;
  years: AgentForm['yearsOfExperience'];
  onChange: (patch: Partial<Pick<AgentForm, 'specializations' | 'yearsOfExperience'>>) => void;
}

/** Specializations (comma separated) and years of experience (blank shows as empty). */
const ExperienceFields: React.FC<Props> = ({ specializations, years, onChange }) => {
  const { t } = useTranslation(['account']);
  return (
    <>
      <div>
        <label htmlFor="specializations" className="block text-sm font-medium text-neutral-700 mb-2">{t('agent.specializations')}</label>
        <textarea
          id="specializations"
          value={specializations}
          onChange={(e) => onChange({ specializations: e.target.value })}
          placeholder={t('agent.specializationsPlaceholder')}
          className={PLAIN_INPUT}
          rows={2}
        />
        <p className="text-xs text-neutral-500 mt-1">{t('agent.specializationsHint')}</p>
      </div>
      <div>
        <label htmlFor="yearsOfExperience" className="block text-sm font-medium text-neutral-700 mb-2">{t('agent.yearsOfExperience')}</label>
        <input
          id="yearsOfExperience"
          type="number"
          min="0"
          max="99"
          value={years === '' || years === 0 ? '' : years}
          onChange={(e) => onChange({ yearsOfExperience: e.target.value === '' ? '' : parseInt(e.target.value) || 0 })}
          placeholder="0"
          className={PLAIN_INPUT}
        />
        <p className="text-xs text-neutral-500 mt-1">{t('agent.yearsOfExperienceHint')}</p>
      </div>
    </>
  );
};

export default ExperienceFields;
