import React from 'react';
import { useTranslation } from 'react-i18next';
import FeedCoverageList from '../feedGuide/FeedCoverageList';
import FeedFormatGuide from '../feedGuide/FeedFormatGuide';
import { ADAPTER_LABELS } from '../../../domain/feedDetection';
import type { DetectResult } from '../../../domain/listingSource';
import type { AddFeedWizardState } from '../../hooks/useAddFeedWizard';
import SamplePreview from './SamplePreview';
import FieldMapEditor from './FieldMapEditor';

interface Props {
  wizard: AddFeedWizardState;
  detected: DetectResult;
  guideOpen: boolean;
  onShowGuide: () => void;
  onToggleGuide: () => void;
  fieldMapOpen: boolean;
  onToggleFieldMap: () => void;
}

/** Step 2: what was detected, a sample listing, the name and the field mapping; then save. */
const DetectedFeedStep: React.FC<Props> = ({
  wizard, detected, guideOpen, onShowGuide, onToggleGuide, fieldMapOpen, onToggleFieldMap,
}) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  const { fieldMap } = wizard;
  return (
    <div className="space-y-4">
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
        <p className="font-semibold text-emerald-800 mb-1">
          ✓ {ADAPTER_LABELS[detected.adapterType] ?? detected.adapterType} {t('listingFeeds:detected')}
        </p>
        <p className="text-sm text-emerald-700">{detected.hint}</p>
      </div>

      {detected.coverage && (
        <FeedCoverageList coverage={detected.coverage} onShowFormat={onShowGuide} />
      )}
      {detected.coverage && guideOpen && (
        <FeedFormatGuide open={guideOpen} onToggle={onToggleGuide} />
      )}

      {detected.sample && (
        <div>
          <p className="text-sm font-semibold text-gray-700 mb-2">{t('listingFeeds:sampleListing')}</p>
          <SamplePreview sample={detected.sample} fieldMap={fieldMap || detected.fieldMap} />
        </div>
      )}

      <label className="block">
        <span className="text-sm font-semibold text-gray-700">{t('listingFeeds:fields.name')}</span>
        <input
          type="text"
          value={wizard.name}
          onChange={(e) => wizard.setName(e.target.value)}
          placeholder={t('listingFeeds:fields.namePlaceholder')}
          className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/30"
        />
      </label>

      {/* Field Mapping Editor */}
      {fieldMap && (
        <FieldMapEditor fieldMap={fieldMap} onChange={wizard.setFieldMap} open={fieldMapOpen} onToggle={onToggleFieldMap} />
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={wizard.save}
          className="flex-1 py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary-dark"
        >
          {t('listingFeeds:saveAndEnable')}
        </button>
        <button
          type="button"
          onClick={wizard.backToInput}
          className="px-4 py-3 border border-gray-200 rounded-xl hover:bg-gray-50 text-sm"
        >
          {t('common:back')}
        </button>
      </div>
    </div>
  );
};

export default DetectedFeedStep;
