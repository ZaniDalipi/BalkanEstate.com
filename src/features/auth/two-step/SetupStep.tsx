import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useCopyText } from '@/src/shared/hooks/useCopyText';
import CodeField from './CodeField';
import { groupedKey } from './codes';
import { useAppSetup, type DrawnSetup } from './useAppSetup';
import { useCodeForm } from './useCodeForm';

const SHIMMER = 'animate-shimmer motion-reduce:animate-none bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 bg-[length:200%_100%]';
const LINK = 'inline-flex items-center min-h-[44px] px-2 text-sm font-semibold text-primary hover:underline';

const AppKey: React.FC<{ setup: DrawnSetup }> = ({ setup }) => {
  const { t } = useTranslation(['auth']);
  const { copied, copy } = useCopyText();
  return (
    <div className="text-center">
      <img src={setup.picture} width={176} height={176} alt={t('auth:twoStep.qrAlt', 'QR code for your authenticator app')} className="mx-auto w-44 h-44 rounded-xl border border-neutral-200" />
      <a href={setup.otpauthUrl} className={`${LINK} sm:hidden`}>{t('auth:twoStep.openApp', 'Open the app on this phone')}</a>
      <p className="mt-2 text-xs text-neutral-500">{t('auth:twoStep.manualKey', 'Can’t scan it? Type this key in the app:')}</p>
      <p data-testid="app-key" className="font-mono text-sm break-words text-neutral-800 select-all">{groupedKey(setup.secret)}</p>
      <button type="button" onClick={() => void copy('key', setup.secret)} className={LINK}>
        {copied === 'key' ? t('auth:twoStep.copied', 'Copied') : t('auth:twoStep.copyKey', 'Copy the key')}
      </button>
    </div>
  );
};

interface SetupStepProps {
  ticket: string;
  onCode: (code: string) => Promise<void>;
  onExpired: () => void;
  /** The app was connected meanwhile, for example in another window. */
  onAlreadySetUp: () => void;
}

/** The first sign-in of an admin: connect an authenticator app. */
const SetupStep: React.FC<SetupStepProps> = ({ ticket, onCode, onExpired, onAlreadySetUp }) => {
  const { t } = useTranslation(['auth']);
  const { data: setup, error, refetch, isFetching } = useAppSetup(ticket);
  const form = useCodeForm('app', onCode, onExpired);
  const refusal = error && 'code' in error ? error.code : null;

  useEffect(() => {
    if (refusal === 'SECOND_STEP_EXPIRED') onExpired();
    if (refusal === 'SECOND_STEP_ALREADY_SET_UP') onAlreadySetUp();
  }, [refusal, onExpired, onAlreadySetUp]);

  return (
    <>
      <p className="mb-4 text-sm text-neutral-600">
        {t('auth:twoStep.setupHint', 'Admin accounts need a second step, so that a stolen password is not enough. You set it up once.')}
      </p>
      <p className="mb-3 text-sm font-medium text-neutral-800">
        {t('auth:twoStep.stepScan', '1. Open an authenticator app, such as Google Authenticator or Microsoft Authenticator, and scan this picture.')}
      </p>
      {setup && <AppKey setup={setup} />}
      {!setup && (isFetching || !error) && <div data-testid="setup-loading" className={`mx-auto w-44 h-44 rounded-xl ${SHIMMER}`} />}
      {!setup && error && !isFetching && (
        <div role="alert" className="p-3 text-center text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl">
          {t('auth:twoStep.setupFailed', 'The setup could not be loaded.')}
          <button type="button" onClick={() => void refetch()} className={`${LINK} block mx-auto`}>{t('auth:twoStep.tryAgain', 'Try again')}</button>
        </div>
      )}
      <p className="mt-4 mb-3 text-sm font-medium text-neutral-800">{t('auth:twoStep.stepType', '2. Type the 6-digit code the app shows.')}</p>
      <CodeField form={form} submitLabel={t('auth:twoStep.connect', 'Connect and sign in')} />
    </>
  );
};

export default SetupStep;
