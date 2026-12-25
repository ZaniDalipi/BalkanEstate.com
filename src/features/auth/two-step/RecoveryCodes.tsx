import React from 'react';
import { useTranslation } from 'react-i18next';
import { useCopyText } from '@/src/shared/hooks/useCopyText';

/** The ten codes, shown this one time. */
const RecoveryCodes: React.FC<{ codes: string[]; onSaved: () => void }> = ({ codes, onSaved }) => {
  const { t } = useTranslation(['auth']);
  const { copied, failed, copy } = useCopyText();
  return (
    <>
      <p className="mb-4 text-sm text-neutral-600">
        {t('auth:twoStep.codesHint', 'If you lose your phone, each of these codes signs you in once. They are shown only now, so keep them somewhere safe.')}
      </p>
      <ul aria-label={t('auth:twoStep.codesTitle', 'Save your recovery codes')} className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-x-4 gap-y-1 p-4 rounded-xl bg-neutral-50 border border-neutral-200 font-mono text-sm text-center text-neutral-900 select-all">
        {codes.map((code) => <li key={code}>{code}</li>)}
      </ul>
      {failed && <p role="alert" className="mt-2 text-sm text-red-600">{t('auth:twoStep.copyFailed', 'Copying did not work. Please select the codes and copy them yourself.')}</p>}
      <div className="flex flex-col gap-2 mt-4">
        <button type="button" onClick={() => void copy('codes', codes.join('\n'))} className="min-h-[48px] px-4 rounded-xl border border-neutral-300 font-semibold text-neutral-800 hover:bg-neutral-50">
          {copied === 'codes' ? t('auth:twoStep.copied', 'Copied') : t('auth:twoStep.copyCodes', 'Copy the codes')}
        </button>
        <button type="button" onClick={onSaved} className="min-h-[48px] px-4 rounded-xl bg-primary text-white font-semibold hover:bg-primary-dark">
          {t('auth:twoStep.saved', 'I saved them')}
        </button>
      </div>
    </>
  );
};

export default RecoveryCodes;
