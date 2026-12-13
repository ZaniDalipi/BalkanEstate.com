import React from 'react';
import { useTranslation } from 'react-i18next';
import ChipGroup from '../inputs/ChipGroup';
import MixedRateFields from './MixedRateFields';
import VariableRateFields from './VariableRateFields';
import { Note } from './Figure';
import type { PanelProps } from './panelTypes';
import type { RateForm } from '../../hooks/useAdvancedSettings';

/** Fixed, fixed-then-variable, or variable (reference + margin). */
const RateStructurePanel: React.FC<PanelProps> = (props) => {
  const { t } = useTranslation('calculators');
  const { rate, setRate } = props.advanced;
  const choose = (kind: RateForm['kind']) => {
    if (kind === rate.kind) return;
    if (kind === 'fixed') setRate({ kind: 'fixed' });
    if (kind === 'mixed') setRate({ kind: 'mixed', fixedYears: 5, laterRate: '' });
    if (kind === 'variable') setRate({ kind: 'variable', reference: 'EURIBOR_6M', referenceRate: '', margin: '' });
  };
  return (
    <div className="space-y-3">
      <ChipGroup<RateForm['kind']>
        label={t('financing.structure.choose', { defaultValue: 'Type of interest rate' })}
        selected={rate.kind}
        onSelect={choose}
        options={[
          { value: 'fixed', label: t('financing.structure.fixed', { defaultValue: 'Fixed for the whole period' }) },
          { value: 'mixed', label: t('financing.structure.mixed', { defaultValue: 'Fixed, then variable' }) },
          { value: 'variable', label: t('financing.structure.variable', { defaultValue: 'Variable' }) },
        ]}
      />
      {rate.kind === 'fixed' && (
        <Note>{t('financing.structure.fixedNote', { defaultValue: 'With a fixed rate, the principal-and-interest payment stays the same as long as the stated loan conditions do not change.' })}</Note>
      )}
      {rate.kind === 'mixed' && <MixedRateFields {...props} rate={rate} />}
      {rate.kind === 'variable' && <VariableRateFields {...props} rate={rate} />}
    </div>
  );
};

export default RateStructurePanel;
