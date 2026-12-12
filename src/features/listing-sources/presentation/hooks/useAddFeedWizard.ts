import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  type DetectMethod,
  type DetectResult,
  type ListingSource,
  detectFeed,
  createMyListingSource,
} from '../../data/listingSourceApi';
import { parsePastedJson } from '../../domain/pastedJson';
import {
  buildAuthHeaders,
  feedToSave,
  nameFromUrl,
  normalizeMongoExtendedJson,
  type FeedAuth,
} from '../../domain/feedDetection';

export type WizardStep = 'input' | 'preview' | 'saving';

const NO_AUTH: FeedAuth = {
  type: 'none', bearerToken: '', apiKeyHeader: 'X-API-Key', apiKeyValue: '', basicUser: '', basicPass: '', extraHeaders: [],
};

/** The add-feed wizard: what was entered, detection, then saving the feed. */
export const useAddFeedWizard = (onSaved: (source: ListingSource) => void) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  const [step, setStep] = useState<WizardStep>('input');
  const [method, setMethod] = useState<DetectMethod>('url');
  const [name, setName] = useState('');
  const [detecting, setDetecting] = useState(false);
  const [detected, setDetected] = useState<DetectResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldMap, setFieldMap] = useState<Record<string, string> | null>(null);
  // URL / RSS
  const [url, setUrl] = useState('');
  // Pasted sample
  const [sampleJson, setSampleJson] = useState('');
  // Custom API (and the optional API URL of a pasted sample)
  const [apiUrl, setApiUrl] = useState('');
  const [auth, setAuth] = useState<FeedAuth>(NO_AUTH);
  const patchAuth = (patch: Partial<FeedAuth>) => setAuth((a) => ({ ...a, ...patch }));

  const inferName = (rawUrl: string) => {
    if (name) return;
    const host = nameFromUrl(rawUrl);
    if (host !== null) setName(host);
  };

  /** Detect from a pasted sample; null (with the reason shown) when it isn't usable JSON. */
  const detectPasted = async (): Promise<DetectResult | null> => {
    const pasted = parsePastedJson(sampleJson);
    if (pasted.ok === false && pasted.empty === true) {
      setError(t('listingFeeds:ui.addFeedWizard.pleasePasteAJsonSample', 'Please paste a JSON sample to analyze.'));
      return null;
    }
    if (pasted.ok === false && pasted.empty === false) {
      setError(
        pasted.line
          ? t('listingFeeds:pasteJson.invalidAt', {
              line: pasted.line, column: pasted.column, reason: pasted.reason,
              defaultValue: "That isn't valid JSON — line {{line}}, column {{column}}: {{reason}}",
            })
          : t('listingFeeds:pasteJson.invalid', { reason: pasted.reason, defaultValue: "That isn't valid JSON: {{reason}}" })
      );
      return null;
    }
    // Strip MongoDB Extended JSON wrappers ($oid/$date/etc.) so users can
    // paste raw exports from Compass/mongoexport without manual cleanup.
    const normalized = normalizeMongoExtendedJson(pasted.value);
    return detectFeed('sampleJson', { sampleJson: JSON.stringify(normalized) });
  };

  const detect = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setDetecting(true);
    try {
      let result: DetectResult | null;
      if (method === 'sampleJson') {
        result = await detectPasted();
      } else if (method === 'customApi') {
        inferName(apiUrl);
        result = await detectFeed('customApi', { url: apiUrl.trim(), authHeaders: buildAuthHeaders(auth) });
      } else {
        // 'url' or 'rss'
        inferName(url);
        result = await detectFeed(method, { url: url.trim() });
      }
      if (!result) return;
      setDetected(result);
      setFieldMap(result.fieldMap);
      setStep('preview');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setDetecting(false);
    }
  };

  const save = async () => {
    if (!detected || !fieldMap) return;
    setStep('saving');
    setError(null);
    try {
      onSaved(await createMyListingSource(feedToSave({ method, url, apiUrl, sampleJson, name, detected, fieldMap })));
    } catch (err) {
      setError((err as Error).message);
      setStep('preview');
    }
  };

  return {
    step, backToInput: () => setStep('input'),
    method, setMethod, name, setName, url, setUrl, sampleJson, setSampleJson, apiUrl, setApiUrl,
    auth, patchAuth, detecting, detected, error, fieldMap, setFieldMap, detect, save,
  };
};

export type AddFeedWizardState = ReturnType<typeof useAddFeedWizard>;
