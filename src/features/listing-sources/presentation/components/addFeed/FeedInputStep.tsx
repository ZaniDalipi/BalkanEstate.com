import React from 'react';
import { useTranslation } from 'react-i18next';
import FeedFormatGuide from '../feedGuide/FeedFormatGuide';
import type { AddFeedWizardState } from '../../hooks/useAddFeedWizard';
import MethodPicker from './MethodPicker';
import LinkOrSampleFields from './LinkOrSampleFields';
import CustomApiFields from './CustomApiFields';

interface Props {
  wizard: AddFeedWizardState;
  guideOpen: boolean;
  onToggleGuide: () => void;
}

/** Step 1: how the feed is reached, then detect (or analyse a pasted sample). */
const FeedInputStep: React.FC<Props> = ({ wizard, guideOpen, onToggleGuide }) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  const { method, detecting } = wizard;
  return (
    <form onSubmit={wizard.detect} className="space-y-5">
      {/* Method picker */}
      <MethodPicker method={method} onChange={wizard.setMethod} />

      <FeedFormatGuide open={guideOpen} onToggle={onToggleGuide} />

      <div className="border-t border-gray-100 pt-4 space-y-4">
        {method === 'customApi' ? (
          <CustomApiFields apiUrl={wizard.apiUrl} onApiUrl={wizard.setApiUrl} auth={wizard.auth} onAuth={wizard.patchAuth} />
        ) : (
          <LinkOrSampleFields
            method={method}
            url={wizard.url} onUrl={wizard.setUrl}
            sampleJson={wizard.sampleJson} onSampleJson={wizard.setSampleJson}
            apiUrl={wizard.apiUrl} onApiUrl={wizard.setApiUrl}
          />
        )}
      </div>

      <button
        type="submit"
        disabled={detecting}
        className="w-full py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary-dark disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {detecting ? (
          <>
            <span className="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            {method === 'sampleJson' ? t('listingFeeds:analyzing') : t('listingFeeds:detecting')}
          </>
        ) : method === 'sampleJson' ? t('listingFeeds:analyzeButton') : t('listingFeeds:detectButton')}
      </button>
    </form>
  );
};

export default FeedInputStep;
