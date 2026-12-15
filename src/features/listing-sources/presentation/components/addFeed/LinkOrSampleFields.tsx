import React from 'react';
import { useTranslation } from 'react-i18next';
import type { DetectMethod } from '../../../domain/listingSource';

interface Props {
  method: Exclude<DetectMethod, 'customApi'>;
  url: string;
  onUrl: (url: string) => void;
  sampleJson: string;
  onSampleJson: (json: string) => void;
  apiUrl: string;
  onApiUrl: (url: string) => void;
}

/** The input of a website, RSS or pasted-sample feed. */
const LinkOrSampleFields: React.FC<Props> = ({ method, url, onUrl, sampleJson, onSampleJson, apiUrl, onApiUrl }) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  return (
    <>
      {/* URL auto-detect */}
      {method === 'url' && (
        <>
          <p className="text-gray-600 text-sm">{t('listingFeeds:wizardDesc')}</p>
          <label className="block">
            <span className="text-sm font-semibold text-gray-700">{t('listingFeeds:fields.baseUrl')}</span>
            <input
              type="url"
              required
              autoFocus
              value={url}
              onChange={(e) => onUrl(e.target.value)}
              placeholder="https://your-agency-website.com"
              className="mt-1 w-full px-4 py-3 border border-gray-200 rounded-xl text-base focus:ring-2 focus:ring-primary/30"
            />
          </label>
        </>
      )}

      {/* RSS/Atom direct URL */}
      {method === 'rss' && (
        <>
          <p className="text-gray-600 text-sm">{t('listingFeeds:method.rssHint')}</p>
          <label className="block">
            <span className="text-sm font-semibold text-gray-700">{t('listingFeeds:fields.feedUrl')}</span>
            <input
              type="url"
              required
              autoFocus
              value={url}
              onChange={(e) => onUrl(e.target.value)}
              placeholder="https://your-site.com/feed/listings.xml"
              className="mt-1 w-full px-4 py-3 border border-gray-200 rounded-xl text-base focus:ring-2 focus:ring-primary/30"
            />
          </label>
        </>
      )}

      {/* Paste JSON sample */}
      {method === 'sampleJson' && (
        <>
          <p className="text-gray-600 text-sm">{t('listingFeeds:method.sampleJsonHint')}</p>
          <label className="block">
            <span className="text-sm font-semibold text-gray-700">{t('listingFeeds:method.pasteJson')}</span>
            <textarea
              required
              autoFocus
              value={sampleJson}
              onChange={(e) => onSampleJson(e.target.value)}
              rows={8}
              placeholder={'[\n  { "title": "Modern apartment", "price": 95000, "city": "Zagreb" }\n]'}
              className="mt-1 w-full px-4 py-3 border border-gray-200 rounded-xl text-sm font-mono focus:ring-2 focus:ring-primary/30 resize-y"
              spellCheck={false}
            />
          </label>
          <label className="block">
            <span className="text-sm font-semibold text-gray-700">
              {t('listingFeeds:fields.apiUrl')} <span className="text-gray-400 font-normal">({t('common:optional')} — {t('listingFeeds:method.apiUrlHint')})</span>
            </span>
            <input
              type="url"
              value={apiUrl}
              onChange={(e) => onApiUrl(e.target.value)}
              placeholder="https://api.your-site.com/listings"
              className="mt-1 w-full px-4 py-3 border border-gray-200 rounded-xl text-base focus:ring-2 focus:ring-primary/30"
            />
          </label>
        </>
      )}
    </>
  );
};

export default LinkOrSampleFields;
