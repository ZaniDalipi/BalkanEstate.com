import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { DetectMethod } from '../../../domain/listingSource';

const METHOD_OPTIONS: { id: DetectMethod; labelKey: string; descKey: string; icon: SoftIconName }[] = [
  { id: 'url',       labelKey: 'method.url',       descKey: 'method.urlDesc',       icon: 'link' },
  { id: 'rss',       labelKey: 'method.rss',       descKey: 'method.rssDesc',       icon: 'megaphone' },
  { id: 'sampleJson', labelKey: 'method.sampleJson', descKey: 'method.sampleJsonDesc', icon: 'clipboard' },
  { id: 'customApi', labelKey: 'method.customApi', descKey: 'method.customApiDesc', icon: 'key' },
];

/** The four ways to add a feed: website, RSS, pasted sample, custom API. */
const MethodPicker: React.FC<{ method: DetectMethod; onChange: (method: DetectMethod) => void }> = ({ method, onChange }) => {
  const { t } = useTranslation(['listingFeeds']);
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {METHOD_OPTIONS.map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors ${
            method === opt.id
              ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
              : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
          }`}
        >
          <SoftIcon name={opt.icon} className="w-7 h-7" />
          <span className="text-sm font-semibold text-gray-800 leading-tight">
            {t(`listingFeeds:${opt.labelKey}`)}
          </span>
          <span className="text-xs text-gray-500 leading-snug">
            {t(`listingFeeds:${opt.descKey}`)}
          </span>
        </button>
      ))}
    </div>
  );
};

export default MethodPicker;
