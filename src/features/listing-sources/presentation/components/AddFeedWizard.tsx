import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ListingSource } from '../../data/listingSourceApi';
import { useAddFeedWizard } from '../hooks/useAddFeedWizard';
import FeedInputStep from './addFeed/FeedInputStep';
import DetectedFeedStep from './addFeed/DetectedFeedStep';

interface Props {
  onCancel: () => void;
  onSaved: (source: ListingSource) => void;
}

/** Add a feed: say how it's reached, check what was detected, save. */
const AddFeedWizard: React.FC<Props> = ({ onCancel, onSaved }) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  const wizard = useAddFeedWizard(onSaved);
  const { step, error, detected } = wizard;
  const [guideOpen, setGuideOpen] = useState(false);
  const [fieldMapOpen, setFieldMapOpen] = useState(false);
  const toggleGuide = () => setGuideOpen((o) => !o);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">{t('listingFeeds:addFeed')}</h2>
        <button type="button" onClick={onCancel} className="text-sm text-gray-500 hover:text-gray-800">
          ← {t('common:back')}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">{error}</div>
      )}

      {/* ── Step 1: Input ─────────────────────────────────────────────────── */}
      {step === 'input' && <FeedInputStep wizard={wizard} guideOpen={guideOpen} onToggleGuide={toggleGuide} />}

      {/* ── Step 2: Preview ───────────────────────────────────────────────── */}
      {step === 'preview' && detected && (
        <DetectedFeedStep
          wizard={wizard}
          detected={detected}
          guideOpen={guideOpen}
          onShowGuide={() => setGuideOpen(true)}
          onToggleGuide={toggleGuide}
          fieldMapOpen={fieldMapOpen}
          onToggleFieldMap={() => setFieldMapOpen(!fieldMapOpen)}
        />
      )}

      {/* ── Step 3: Saving ────────────────────────────────────────────────── */}
      {step === 'saving' && (
        <div className="text-center py-12">
          <div className="inline-block w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin mb-4" />
          <p className="text-gray-600">{t('common:saving')}…</p>
        </div>
      )}
    </div>
  );
};

export default AddFeedWizard;
