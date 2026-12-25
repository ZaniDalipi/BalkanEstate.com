import React from 'react';
import { useTranslation } from 'react-i18next';
import type { HowItWorksFormData } from '../../hooks/useHowItWorksManager';
import { convertToYouTubeEmbedUrl, isYouTubeUrl } from '../../../domain/howItWorksContent';

/** The video link (YouTube links become embed links) and its preview. */
const HowItWorksVideoFields: React.FC<{ formData: HowItWorksFormData; setFormData: React.Dispatch<React.SetStateAction<HowItWorksFormData>> }> = ({ formData, setFormData }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <>
      {/* Video URL / Embed URL input */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:ui.howItWorksManagerForm.youtubeUrlOrVideoUrl', 'YouTube URL or Video URL')}
        </label>
        <input
          type="url"
          value={formData.url === 'placeholder' ? '' : formData.url}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, url: e.target.value }))
          }
          onBlur={(e) => {
            const converted = convertToYouTubeEmbedUrl(e.target.value);
            if (converted !== e.target.value) {
              setFormData((prev) => ({ ...prev, url: converted }));
            }
          }}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData('text');
            if (isYouTubeUrl(pasted)) {
              e.preventDefault();
              setFormData((prev) => ({ ...prev, url: convertToYouTubeEmbedUrl(pasted) }));
            }
          }}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="https://www.youtube.com/watch?v=VIDEO_ID"
        />
        <p className="text-xs text-gray-500 mt-1">
          {t('admin:ui.howItWorksManagerForm.pasteAYoutubeLinkIt', 'Paste a YouTube link — it will be auto-converted to embed format. Video files are not uploaded.')}
        </p>

        {formData.url && formData.url.includes('youtube.com/embed') && (
          <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
            {t('admin:ui.howItWorksManagerForm.youtubeVideoDetectedEmbedUrl', 'YouTube video detected — embed URL ready')}
          </p>
        )}
      </div>

      {/* Video preview */}
      {formData.url && formData.url !== 'placeholder' && (
        <div className="space-y-2">
          {isYouTubeUrl(formData.url) && (
            <div className="relative w-full rounded-lg overflow-hidden" style={{ paddingBottom: '56.25%' }}>
              <iframe
                className="absolute top-0 left-0 w-full h-full"
                src={convertToYouTubeEmbedUrl(formData.url)}
                title={t('admin:ui.howItWorksManagerForm.videoPreview', 'Video preview')}
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
        </div>
      )}

    </>
  );
};

export default HowItWorksVideoFields;
