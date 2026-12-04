import React from 'react';
import { MapLocationPicker } from '@/src/features/seller';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import { Field, SectionTitle, TextInput, type EditSectionProps } from './editFields';

/** Address, city, country, postcode and the marker on the map (the same picker as listings). */
const EditLocation: React.FC<EditSectionProps> = ({ form, setForm }) => {
  const t = useAgencyT();
  return (
    <div className="space-y-4">
      <SectionTitle dot="bg-emerald-500">{t('agencyDetails:editModal.location')}</SectionTitle>
      <Field label={t('agencyDetails:editModal.address')}>
        <TextInput form={form} setForm={setForm} field="address" />
      </Field>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Field label={t('agencyDetails:editModal.city')}><TextInput form={form} setForm={setForm} field="city" /></Field>
        <Field label={t('agencyDetails:editModal.country')}><TextInput form={form} setForm={setForm} field="country" /></Field>
        <Field label={t('agencyDetails:editModal.zipCode')}><TextInput form={form} setForm={setForm} field="zipCode" /></Field>
      </div>
      <MapLocationPicker
        lat={form.lat ?? 42.0}
        lng={form.lng ?? 21.0}
        address={form.address}
        country={form.country}
        city={form.city}
        onLocationChange={(lat, lng) => setForm(prev => ({ ...prev, lat, lng }))}
        onAddressChange={address => setForm(prev => ({ ...prev, address }))}
      />
    </div>
  );
};

export default EditLocation;
