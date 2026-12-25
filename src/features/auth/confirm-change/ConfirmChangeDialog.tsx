import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/constants';
import { useEscapeLayer } from '@/src/features/developments/components/public/explorer/useEscapeLayer';
import { useFocusTrap } from '@/src/features/developments/components/public/explorer/drawer/useFocusTrap';
import { acceptConfirmation, cancelConfirmation } from '@/src/shared/api/changeConfirmation';
import CodeField from '../two-step/CodeField';
import { useCodeForm } from '../two-step/useCodeForm';
import PasswordProofForm from './PasswordProofForm';
import { confirmChange } from './confirmChangeApi';

const CodeProofForm: React.FC = () => {
  const { t } = useTranslation(['auth']);
  const form = useCodeForm('app', async (code) => acceptConfirmation(await confirmChange({ code })));
  return <CodeField autoFocus form={form} submitLabel={t('auth:confirmChange.submit', 'Confirm')} />;
};

/** An admin proves who they are before a change; the change then goes on by itself. Last in the body, so it lies above the window that asked. */
const ConfirmChangeDialog: React.FC = () => {
  const { t } = useTranslation(['auth']);
  const [proof, setProof] = useState<'password' | 'code'>('password');
  const dialog = useRef<HTMLDivElement>(null);
  const trapTab = useFocusTrap(dialog);
  const cancel = () => cancelConfirmation(t('auth:confirmChange.cancelled', 'Nothing was changed, because you did not confirm it.'));
  useEscapeLayer(dialog, cancel);

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="confirm-change-title" aria-describedby="confirm-change-hint" tabIndex={-1} onKeyDown={trapTab}
        className="relative w-full max-w-md p-6 sm:p-8 landscape:p-5 bg-white rounded-2xl shadow-lg outline-none dialog-fit">
        <button type="button" onClick={cancel} aria-label={t('auth:twoStep.cancel', 'Cancel')} className="absolute top-3 right-3 flex items-center justify-center w-11 h-11 rounded-full text-neutral-500 hover:bg-neutral-100">
          <XMarkIcon className="w-5 h-5" />
        </button>
        <h2 id="confirm-change-title" className="mb-2 pr-10 text-xl font-bold text-neutral-900">{t('auth:confirmChange.title', 'Confirm it’s you')}</h2>
        <p id="confirm-change-hint" className="mb-5 text-sm text-neutral-600">
          {t('auth:confirmChange.hint', 'Changes in the admin area need this. It counts for one minute, then you are asked again.')}
        </p>
        {proof === 'password'
          ? <PasswordProofForm onPassword={async (password) => acceptConfirmation(await confirmChange({ password }))} onNoPassword={() => setProof('code')} />
          : <CodeProofForm />}
        <button type="button" onClick={() => setProof(proof === 'password' ? 'code' : 'password')} className="w-full min-h-[44px] mt-2 text-sm font-semibold text-primary hover:underline">
          {proof === 'password' ? t('auth:confirmChange.useCode', 'Use a code from my app') : t('auth:confirmChange.usePassword', 'Use my password')}
        </button>
      </div>
    </div>,
    document.body,
  );
};

export default ConfirmChangeDialog;
