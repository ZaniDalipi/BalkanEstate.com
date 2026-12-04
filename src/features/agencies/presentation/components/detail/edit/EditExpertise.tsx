import React from 'react';
import { splitList } from '../../../../domain/agencyEditForm';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import { Field, INPUT, SectionTitle, type EditSectionProps } from './editFields';

const LISTS = [
  { field: 'specialties', label: 'agencyDetails:editModal.specialtiesLabel', placeholderKey: 'agencies:ui.agencyDetailPage.residentialCommercialLuxuryProperties', placeholder: 'Residential, Commercial, Luxury Properties' },
  { field: 'certifications', label: 'agencyDetails:editModal.certificationsLabel', placeholderKey: 'agencies:ui.agencyDetailPage.licensedRealEstateAgencyIso', placeholder: 'Licensed Real Estate Agency, ISO Certified' },
  { field: 'languages', label: 'agencyDetails:editModal.languagesLabel', placeholderKey: 'agencies:ui.agencyDetailPage.englishSerbianCroatianAlbanian', placeholder: 'English, Serbian, Croatian, Albanian' },
] as const;

/** Specialties, certifications and languages, each typed as a comma-separated list. */
const EditExpertise: React.FC<EditSectionProps> = ({ form, setForm }) => {
  const t = useAgencyT();
  return (
    <div className="space-y-4">
      <SectionTitle dot="bg-violet-500">{t('agencyDetails:editModal.specialtiesCerts')}</SectionTitle>
      {LISTS.map(list => (
        <Field key={list.field} label={t(list.label)}>
          <input
            type="text"
            value={form[list.field].join(', ')}
            onChange={e => { const items = splitList(e.target.value); setForm(prev => ({ ...prev, [list.field]: items })); }}
            className={INPUT}
            placeholder={t(list.placeholderKey, list.placeholder)}
          />
          {list.field === 'languages' && <p className="text-xs text-slate-400 mt-1.5">{t('agencyDetails:editModal.languagesHint')}</p>}
        </Field>
      ))}
    </div>
  );
};

export default EditExpertise;
