import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/features/developments/presentation/components/ui/button';
import { Input } from '@/src/shared/components/ui/Input';
import { useListingAttachment } from '../../../hooks/useDevelopmentMutations';
import type { CreateUnitPayload, DevelopmentBuilding, DevelopmentFloor, DevelopmentUnit, UnitPrefill } from '../../../../domain/types';
import { nextUnitNumbers } from '../../../../domain/inventoryNaming';
import { FormSelect } from '../../shared/FormSelect';
import { BuildingSelect } from './BuildingSelect';
import { useStructureOptions } from './useStructureOptions';
import { useUnitChoices } from './useUnitChoices';
import { usePrefillDescription } from './usePrefillDescription';
import { FillFromListing } from './FillFromListing';
import { UnitFeatureToggles } from './UnitFeatureToggles';
import { roleCan } from './permissions';
import { isZone } from '../../../../domain/inventoryLayout';
import { useApiErrorText } from '../../../hooks/useApiErrorText';
import { useUnitTarget } from './useUnitTarget';
import { StoreysInput } from './StoreysInput';
import { useStoreysField } from './useStoreysField';

interface AddUnitsFormProps {
  developmentId: string;
  buildings: DevelopmentBuilding[];
  floors: DevelopmentFloor[];
  createUnit: (payload: CreateUnitPayload) => Promise<{ unit: DevelopmentUnit }>;
  isCreating: boolean;
  onError: (message: string | null) => void;
  role?: string;
}

/** A listing's unit fields as a create payload (features are merged by the caller). */
const fromListing = ({ features: _f, unitType: _t, ...rest }: UnitPrefill['fields']): Partial<CreateUnitPayload> => rest;

/**
 * Add one or several apartments to a floor. The unit number is suggested from
 * the floor ("401", or continuing "A-402" → "A-403") and moves on after each
 * add; "How many" adds a run of numbers in one go.
 */
export const AddUnitsForm: React.FC<AddUnitsFormProps> = ({ developmentId, buildings, floors, createUnit, isCreating, onError, role }) => {
  const { t } = useTranslation('developments');
  const apiText = useApiErrorText();
  const [numberText, setNumberText] = useState<string | null>(null);
  const [countText, setCountText] = useState('1');
  // A zone holds villas; with only a zone to choose, start there.
  const [unitType, setUnitType] = useState(() => (buildings.length === 1 && isZone(buildings[0]) ? 'villa' : 'apartment'));
  const [features, setFeatures] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [prefill, setPrefill] = useState<(UnitPrefill & { link: boolean }) | null>(null);
  const { attach } = useListingAttachment(developmentId);
  const canLink = roleCan(role, 'listing.attach');
  const options = useStructureOptions(developmentId, buildings, floors);
  const choices = useUnitChoices();
  const describe = usePrefillDescription();

  const target = useUnitTarget(developmentId, buildings, floors);
  const { buildingId, building, floor, zone } = target;
  const storeysField = useStoreysField(unitType, zone);

  // One listing describes one apartment, so a filled form adds a single unit.
  const count = prefill ? 1 : Math.max(1, Math.min(50, Number.parseInt(countText, 10) || 1));
  const existing = target.existingNumbers;
  const custom = numberText?.trim();
  const numbers = !target.ready
    ? []
    : custom
      ? [custom, ...(count > 1 ? nextUnitNumbers([...existing, custom], target.level, count - 1) : [])]
      : nextUnitNumbers(existing, target.level, count, building?.code ?? (zone ? 'V' : ''));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target.ready || numbers.length === 0) return;
    const storeys = storeysField.check();
    if (storeys.ok === false) return;
    onError(null);
    setBusy(true);
    try {
      for (const unitNumber of numbers) {
        const { unit } = await createUnit({ ...(prefill ? fromListing(prefill.fields) : {}), buildingId, ...(floor ? { floorId: floor.id } : {}), unitNumber, unitType: unitType.trim() || 'apartment', features, ...(storeys.value ? { storeys: storeys.value } : {}) });
        if (prefill?.link) await attach({ unitId: unit.id, listingId: prefill.listing.id });
      }
      setNumberText(null);
      setCountText('1');
      setFeatures([]);
      setPrefill(null);
    } catch (err) {
      onError(apiText.text(err));
    } finally {
      setBusy(false);
    }
  };

  const applyListing = (p: UnitPrefill, link: boolean) => {
    setPrefill({ ...p, link });
    if (p.fields.unitType) setUnitType(p.fields.unitType);
    if (p.fields.features?.length) setFeatures((prev) => [...new Set([...prev, ...(p.fields.features ?? [])])]);
    const match = target.buildingFloors.find((f) => f.level === p.floorLevel);
    if (match && !target.floorId) target.setFloorId(match.id);
  };
  const chooseBuilding = (id: string) => {
    // Keep the listing's floor when the newly chosen building has that level.
    target.chooseBuilding(id, prefill?.floorLevel);
    setNumberText(null);
    if (isZone(buildings.find((b) => b.id === id))) setUnitType('villa');
  };

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <FillFromListing
        developmentId={developmentId}
        source={prefill ? { title: prefill.listing.title, filled: Object.keys(prefill.fields).length, skipped: prefill.skipped, link: prefill.link, details: describe(prefill.fields) } : null}
        canLink={canLink}
        disabled={busy}
        onFill={applyListing}
        onUndo={() => setPrefill(null)}
        onLinkChange={(link) => setPrefill((cur) => (cur ? { ...cur, link } : cur))}
        mode="create"
      />
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-[1.7fr_1.1fr_0.9fr_0.5fr_1fr_auto] lg:items-end">
        <BuildingSelect options={options.buildingOptions} value={buildingId} onChange={chooseBuilding} />
        {zone ? (
          <p className="self-end pb-3 text-sm text-slate-600">{t('unit.zoneLevel', 'Villas: no floor needed')}</p>
        ) : (
          <FormSelect
            label={t('detail.floors')}
            placeholder="—"
            options={options.floorOptions(buildingId)}
            value={target.floorId}
            disabled={!buildingId}
            onChange={(e) => {
              target.setFloorId(e.target.value);
              setNumberText(null);
            }}
          />
        )}
        <Input label={t('unit.number')} value={numberText ?? numbers[0] ?? ''} placeholder={target.ready ? undefined : '401'} onChange={(e) => setNumberText(e.target.value || null)} disabled={!target.ready} />
        <Input label={t('unit.howMany', 'How many')} type="number" min={1} max={50} value={countText} onChange={(e) => setCountText(e.target.value)} disabled={!target.ready || !!prefill} />
        <FormSelect label={t('unit.type')} options={choices.types(unitType)} value={unitType} onChange={(e) => setUnitType(e.target.value)} />
        <Button type="submit" variant="outline" disabled={busy || isCreating || !target.ready || numbers.length === 0}>
          {count > 1 ? t('unit.addMany', { n: count, defaultValue: 'Add units ({{n}})' }) : t('unit.add')}
        </Button>
      </div>
      {target.ready && numbers.length > 0 && (
        <p className="text-xs text-slate-600" aria-live="polite">
          {t('unit.numbersHint', { numbers: numbers.join(', '), defaultValue: 'Adds {{numbers}}.' })}
        </p>
      )}
      {storeysField.asked && <StoreysInput value={storeysField.text} error={storeysField.error} onChange={storeysField.change} disabled={!target.ready} />}
      <UnitFeatureToggles value={features} onChange={setFeatures} />
    </form>
  );
};
