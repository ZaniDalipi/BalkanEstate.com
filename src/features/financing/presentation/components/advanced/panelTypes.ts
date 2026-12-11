import type { FinancingModel } from '../../hooks/useFinancingModel';
import type { EurFormatter } from '../../hooks/useEurFormat';
import type { FinancingForm } from '../../hooks/useFinancingForm';
import type { AdvancedSettings } from '../../hooks/useAdvancedSettings';

/** What every "Explore financing options" panel receives. */
export interface PanelProps {
  model: FinancingModel;
  fmt: EurFormatter;
  form: FinancingForm;
  advanced: AdvancedSettings;
}
