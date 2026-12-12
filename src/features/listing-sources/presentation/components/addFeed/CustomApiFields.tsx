import React from 'react';
import { useTranslation } from 'react-i18next';
import type { FeedAuth } from '../../../domain/feedDetection';
import AuthHeadersEditor from './AuthHeadersEditor';

interface Props {
  apiUrl: string;
  onApiUrl: (url: string) => void;
  auth: FeedAuth;
  onAuth: (patch: Partial<FeedAuth>) => void;
}

/** A custom API: its URL and how to sign in to it (none, bearer token, API key, basic, extra headers). */
const CustomApiFields: React.FC<Props> = ({ apiUrl, onApiUrl, auth, onAuth }) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  return (
    <>
      <p className="text-gray-600 text-sm">{t('listingFeeds:method.customApiHint')}</p>
      <label className="block">
        <span className="text-sm font-semibold text-gray-700">{t('listingFeeds:fields.apiUrl')}</span>
        <input
          type="url"
          required
          autoFocus
          value={apiUrl}
          onChange={(e) => onApiUrl(e.target.value)}
          placeholder="https://api.your-site.com/listings"
          className="mt-1 w-full px-4 py-3 border border-gray-200 rounded-xl text-base focus:ring-2 focus:ring-primary/30"
        />
      </label>

      <div>
        <span className="text-sm font-semibold text-gray-700 block mb-2">{t('listingFeeds:fields.authType')}</span>
        <div className="flex gap-2 flex-wrap">
          {(['none', 'bearer', 'apiKey', 'basic'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => onAuth({ type })}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                auth.type === type
                  ? 'bg-primary text-white border-primary'
                  : 'border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              {t(`listingFeeds:auth.${type}`)}
            </button>
          ))}
        </div>
      </div>

      {auth.type === 'bearer' && (
        <label className="block">
          <span className="text-sm font-semibold text-gray-700">{t('listingFeeds:auth.bearerToken')}</span>
          <input
            type="password"
            value={auth.bearerToken}
            onChange={(e) => onAuth({ bearerToken: e.target.value })}
            placeholder="eyJhbGci..."
            className="mt-1 w-full px-4 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/30"
          />
        </label>
      )}

      {auth.type === 'apiKey' && (
        <div className="flex gap-3">
          <label className="flex-1 block">
            <span className="text-sm font-semibold text-gray-700">{t('listingFeeds:auth.headerName')}</span>
            <input
              type="text"
              value={auth.apiKeyHeader}
              onChange={(e) => onAuth({ apiKeyHeader: e.target.value })}
              placeholder={t('listingFeeds:ui.addFeedWizard.xApiKey', 'X-API-Key')}
              className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/30"
            />
          </label>
          <label className="flex-[2] block">
            <span className="text-sm font-semibold text-gray-700">{t('listingFeeds:auth.apiKeyValue')}</span>
            <input
              type="password"
              value={auth.apiKeyValue}
              onChange={(e) => onAuth({ apiKeyValue: e.target.value })}
              placeholder="your-api-key"
              className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/30"
            />
          </label>
        </div>
      )}

      {auth.type === 'basic' && (
        <div className="flex gap-3">
          <label className="flex-1 block">
            <span className="text-sm font-semibold text-gray-700">{t('listingFeeds:auth.username')}</span>
            <input
              type="text"
              value={auth.basicUser}
              onChange={(e) => onAuth({ basicUser: e.target.value })}
              placeholder="username"
              className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/30"
            />
          </label>
          <label className="flex-1 block">
            <span className="text-sm font-semibold text-gray-700">{t('listingFeeds:auth.password')}</span>
            <input
              type="password"
              value={auth.basicPass}
              onChange={(e) => onAuth({ basicPass: e.target.value })}
              placeholder="••••••••"
              className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/30"
            />
          </label>
        </div>
      )}

      <div>
        <span className="text-sm font-semibold text-gray-700 block mb-2">{t('listingFeeds:auth.extraHeaders')}</span>
        <AuthHeadersEditor
          rows={auth.extraHeaders}
          onChange={(extraHeaders) => onAuth({ extraHeaders })}
          addLabel={t('listingFeeds:auth.addHeader')}
        />
      </div>
    </>
  );
};

export default CustomApiFields;
