import React from 'react';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import { Field, SectionTitle, TextInput, type EditSectionProps } from './editFields';

const NETWORKS = [
  { field: 'facebookUrl', label: 'agencyDetails:editModal.facebookUrl', placeholder: 'https://facebook.com/...' },
  { field: 'instagramUrl', label: 'agencyDetails:editModal.instagramUrl', placeholder: 'https://instagram.com/...' },
  { field: 'linkedinUrl', label: 'agencyDetails:editModal.linkedinUrl', placeholder: 'https://linkedin.com/...' },
  { field: 'twitterUrl', label: 'agencyDetails:editModal.twitterUrl', placeholder: 'https://twitter.com/...' },
] as const;

/** The agency's social profile links. */
const EditSocial: React.FC<EditSectionProps> = ({ form, setForm }) => {
  const t = useAgencyT();
  return (
    <div className="space-y-4">
      <SectionTitle dot="bg-sky-500">{t('agencyDetails:editModal.socialMedia')}</SectionTitle>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {NETWORKS.map(n => (
          <Field key={n.field} label={t(n.label)}>
            <TextInput form={form} setForm={setForm} field={n.field} type="url" placeholder={n.placeholder} />
          </Field>
        ))}
      </div>
    </div>
  );
};

export default EditSocial;
