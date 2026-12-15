import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { BALKAN_LOCATIONS } from '@/utils/balkanLocations';
import { MapLocationPicker } from '@/src/features/seller';
import type { StepError, WizardDraft } from '../../../domain/wizard';
import { PrecisionNote } from './PrecisionNote';
import { SelectField, TextField } from './fields';

interface Props { draft: WizardDraft; update: (p: Partial<WizardDraft>) => void; error: StepError | null; markets: string[] }

export const LocationStep: React.FC<Props> = ({ draft, update, error, markets }) => {
  const { t } = useTranslation('valuation');
  const countries = BALKAN_LOCATIONS.filter((c) => markets.includes(c.code));
  const country = countries.find((c) => c.code === draft.countryCode);
  const city = useMemo(() => country?.cities.find((c) => c.name === draft.city), [country, draft.city]);
  const err = (f: string) => (error?.field === f ? t(error.key, error.fallback) : null);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label={t('v2.location.country', 'Country')} value={draft.countryCode} error={err('countryCode')}
          onChange={(v) => update({ countryCode: v, city: '', lat: null, lng: null, precision: 'city' })}
          options={[{ value: '', label: t('v2.location.chooseCountry', 'Choose a country') }, ...countries.map((c) => ({ value: c.code, label: c.name }))]}
        />
        <SelectField
          label={t('v2.location.city', 'City or town')} value={draft.city} error={err('city')}
          onChange={(v) => update({ city: v, lat: null, lng: null, precision: 'city' })}
          options={[{ value: '', label: t('v2.location.chooseCity', 'Choose a city') }, ...(country?.cities ?? []).map((c) => ({ value: c.name, label: c.name }))]}
        />
        <TextField label={t('v2.location.neighbourhood', 'Neighbourhood (optional)')} value={draft.neighbourhood}
          onChange={(v) => update({ neighbourhood: v, precision: draft.lat === null ? (v.trim() ? 'neighbourhood' : 'city') : draft.precision })} />
        <TextField label={t('v2.location.address', 'Street address (optional)')} value={draft.address} autoComplete="street-address"
          hint={t('v2.location.addressPrivacy', 'Only you can see the address. It is never shown to anyone without your permission.')}
          onChange={(v) => update({ address: v })} />
      </div>

      {country && city && (
        <MapLocationPicker
          lat={draft.lat ?? city.lat} lng={draft.lng ?? city.lng} address={draft.address} zoom={draft.lat === null ? 13 : 16}
          country={country.name} city={city.name} cityLat={city.lat} cityLng={city.lng}
          title={t('v2.location.pin', 'Pin the property on the map (optional)')}
          onLocationChange={(lat, lng) => update({ lat, lng, precision: draft.lat === null ? 'street' : draft.precision })}
          onAddressChange={(address) => update({ address })}
        />
      )}

      <PrecisionNote value={draft.precision} pinned={draft.lat !== null} onChange={(precision) => update({ precision })} />
    </div>
  );
};
