import React from 'react';
import { useTranslation } from 'react-i18next';
import type { User } from '@/src/shared/types/models';
import { MapLocationPicker } from '@/src/features/seller';
import { BALKAN_CENTRE } from '../../../domain/accountConstants';
import {
  addServiceArea, hasOfficePin, removeServiceArea, toggleLanguage, type AgentForm,
} from '../../../domain/agentProfileForm';
import AgencyFields from './AgencyFields';
import ExperienceFields from './ExperienceFields';
import LanguagesPicker from './LanguagesPicker';
import LicenseStatus from './LicenseStatus';
import ServiceAreasField from './ServiceAreasField';

interface Props {
  formData: User;
  setFormData: React.Dispatch<React.SetStateAction<User>>;
  agentForm: AgentForm;
  setAgentForm: React.Dispatch<React.SetStateAction<AgentForm>>;
}

/** An agent's professional details: agency, licence, languages, experience, office and service areas. */
const AgentProfileFields: React.FC<Props> = ({ formData, setFormData, agentForm, setAgentForm }) => {
  const { t } = useTranslation(['account']);
  const patch = (p: Partial<AgentForm>) => setAgentForm(prev => ({ ...prev, ...p }));
  const pinned = hasOfficePin(agentForm);

  return (
    <fieldset className="space-y-6 animate-fade-in border-t border-white/30 pt-8">
      <div className="flex items-center justify-between -mt-2 mb-4">
        <legend className="text-lg font-semibold text-neutral-700">{t('agent.agentInformation')}</legend>
        {formData.licenseVerified && (
          <span className="px-3 py-1 text-sm bg-green-100/60 backdrop-blur-sm text-green-800 rounded-xl border border-green-200/50 font-medium">
            ✓ {t('agent.licenseVerified')}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <AgencyFields formData={formData} setFormData={setFormData} />
        <div className="relative md:col-span-2">
          <LicenseStatus formData={formData} setFormData={setFormData} />
        </div>
      </div>

      <LanguagesPicker languages={agentForm.languages} onToggle={l => setAgentForm(prev => ({ ...prev, languages: toggleLanguage(prev.languages, l) }))} />
      <ExperienceFields specializations={agentForm.specializations} years={agentForm.yearsOfExperience} onChange={patch} />

      {/* No country or city: an office can be anywhere the app covers. A 0,0 pin is "never set". */}
      <MapLocationPicker
        lat={pinned ? agentForm.lat : BALKAN_CENTRE.lat}
        lng={pinned ? agentForm.lng : BALKAN_CENTRE.lng}
        address={agentForm.streetAddress || agentForm.city || t('agent.selectLocation', 'Select location')}
        title={t('agent.officeLocation', 'Office Location')}
        onLocationChange={(lat, lng) => patch({ lat, lng })}
        onAddressChange={(streetAddress) => patch({ streetAddress })}
        zoom={pinned ? 14 : 6}
        autoDetectLocation={!pinned}
      />

      <ServiceAreasField
        areas={agentForm.serviceAreas}
        onAdd={area => setAgentForm(prev => ({ ...prev, serviceAreas: addServiceArea(prev.serviceAreas, area) }))}
        onRemove={area => setAgentForm(prev => ({ ...prev, serviceAreas: removeServiceArea(prev.serviceAreas, area) }))}
      />
    </fieldset>
  );
};

export default AgentProfileFields;
