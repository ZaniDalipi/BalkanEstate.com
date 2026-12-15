import React from 'react';
import { useTranslation } from 'react-i18next';
import { sampleSummary } from '../../../domain/feedDetection';

/** The detected feed's first listing, read through the field map. */
const SamplePreview: React.FC<{ sample?: Record<string, unknown>; fieldMap: Record<string, string> }> = ({
  sample,
  fieldMap,
}) => {
  const { t } = useTranslation();
  if (!sample) return null;
  const { title, price, city, image } = sampleSummary(sample, fieldMap);

  return (
    <div className="bg-white/60 border border-white/50 rounded-2xl overflow-hidden flex gap-3 p-3">
      {image && (
        <img
          src={image}
          alt=""
          className="w-20 h-20 object-cover rounded-xl flex-shrink-0 bg-gray-100"
          onError={(e) => (e.currentTarget.style.display = 'none')}
        />
      )}
      <div className="min-w-0">
        {title && <p className="font-semibold text-gray-900 truncate">{title}</p>}
        {price && <p className="text-sm text-primary font-bold">{price}</p>}
        {city && <p className="text-xs text-gray-500">{city}</p>}
        {!title && !price && !city && (
          <p className="text-xs text-gray-400 italic">{t('listingFeeds:ui.addFeedWizard.sampleItemFoundFieldsWill', 'Sample item found — fields will be mapped on import')}</p>
        )}
      </div>
    </div>
  );
};

export default SamplePreview;
