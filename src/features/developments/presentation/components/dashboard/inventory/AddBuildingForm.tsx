import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/features/developments/presentation/components/ui/button';
import { Input } from '@/src/shared/components/ui/Input';
import type { BuildingKind, CreateBuildingPayload } from '../../../../domain/types';

interface AddBuildingFormProps {
  /** Resorts and villa projects add zones of villas as well as apartment blocks. */
  withZones: boolean;
  isCreating: boolean;
  createBuilding: (payload: CreateBuildingPayload) => Promise<unknown>;
  /** Shows the server's reason; null clears it. Rejects are reported here, never thrown. */
  onError: (error: unknown) => void;
}

/**
 * Name a new building. In a resort or villa project the owner first says what it is: a zone
 * ("Villas – Phase 1", its villas are added straight away as units) or an apartment block (with floors).
 */
export const AddBuildingForm: React.FC<AddBuildingFormProps> = ({ withZones, isCreating, createBuilding, onError }) => {
  const { t } = useTranslation('developments');
  const [name, setName] = useState('');
  const [kind, setKind] = useState<BuildingKind>(withZones ? 'zone' : 'building');
  const zone = withZones && kind === 'zone';

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onError(null);
    try {
      await createBuilding({ name: name.trim(), ...(withZones ? { kind } : {}) });
      setName('');
    } catch (err) {
      onError(err);
    }
  };

  return (
    <form className="space-y-2" onSubmit={onSubmit}>
      {withZones && (
        <fieldset>
          <legend className="mb-1 text-sm font-medium text-slate-800">{t('building.kindLabel', 'What are you adding?')}</legend>
          <div className="flex flex-wrap gap-2">
            {(['zone', 'building'] as const).map((k) => (
              <label key={k} className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm ${kind === k ? 'border-primary bg-primary/5 font-semibold text-slate-900' : 'border-slate-300 text-slate-700'}`}>
                <input type="radio" name="building-kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="h-4 w-4" />
                {k === 'zone' ? t('building.kindZone', 'Zone of villas or houses') : t('building.kindBlock', 'Apartment block')}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Input
            label={zone ? t('building.zoneName', 'Zone name') : t('building.name')}
            placeholder={zone ? t('building.zonePlaceholder', 'e.g. Villas – Phase 1') : undefined}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <Button type="submit" variant="outline" disabled={isCreating || !name.trim()}>
          {zone ? t('building.addZone', 'Add zone') : t('building.add')}
        </Button>
      </div>
      {zone && <p className="text-xs text-slate-600">{t('building.zoneHint', 'Villas in a zone have no floors: you add them straight away as units below.')}</p>}
    </form>
  );
};
