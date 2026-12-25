import React, { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/constants';
import { useAppContext } from '@/context/AppContext';
import { useEscapeLayer } from '@/src/features/developments/components/public/explorer/useEscapeLayer';
import { useFocusTrap } from '@/src/features/developments/components/public/explorer/drawer/useFocusTrap';
import type { User } from '@/src/shared/types';
import EnterCodeStep from './EnterCodeStep';
import RecoveryCodes from './RecoveryCodes';
import SetupStep from './SetupStep';
import { useSecondStepStore, type PendingSecondStep } from './pendingSecondStep';
import { confirmSetup, verifyCode } from './twoStepApi';

type Step =
  | { name: PendingSecondStep['mode'] }
  | { name: 'codes'; codes: string[]; user: User }
  | { name: 'expired' };

/** The second step of an admin's sign-in: a code, or connecting the app the first time. */
const SecondStepDialog: React.FC<{ pending: PendingSecondStep }> = ({ pending }) => {
  const { t } = useTranslation(['auth']);
  const { dispatch, completeSignIn } = useAppContext();
  const close = useSecondStepStore((store) => store.close);
  const [step, setStep] = useState<Step>({ name: pending.mode });
  const dialog = useRef<HTMLDivElement>(null);
  const trapTab = useFocusTrap(dialog);

  const finish = useCallback(async (user: User) => { close(); await completeSignIn(user); }, [close, completeSignIn]);
  // The app is connected and the session is open by the time the recovery codes show: leaving them signs in too.
  const leave = () => { if (step.name === 'codes') void finish(step.user); else close(); };
  useEscapeLayer(dialog, leave, step.name !== 'codes');

  const expire = useCallback(() => setStep({ name: 'expired' }), []);
  const askForCode = useCallback(() => setStep({ name: 'code' }), []);
  const connect = async (code: string): Promise<void> => {
    const { user, recoveryCodes } = await confirmSetup(pending.ticket, code);
    setStep({ name: 'codes', codes: recoveryCodes, user });
  };
  const signInAgain = () => {
    close();
    dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
  };

  const title = {
    code: t('auth:twoStep.enterCodeTitle', 'Enter your code'),
    setup: t('auth:twoStep.setupTitle', 'Protect your admin account'),
    codes: t('auth:twoStep.codesTitle', 'Save your recovery codes'),
    expired: t('auth:twoStep.expiredTitle', 'That took too long'),
  }[step.name];

  return (
    <div className="fixed inset-0 z-[9000] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="second-step-title" tabIndex={-1} onKeyDown={trapTab}
        className="relative w-full max-w-md p-6 sm:p-8 landscape:p-5 bg-white rounded-2xl shadow-lg outline-none dialog-fit">
        {step.name !== 'codes' && (
          <button type="button" onClick={leave} aria-label={t('auth:twoStep.cancel', 'Cancel')} className="absolute top-3 right-3 flex items-center justify-center w-11 h-11 rounded-full text-neutral-500 hover:bg-neutral-100">
            <XMarkIcon className="w-5 h-5" />
          </button>
        )}
        <h2 id="second-step-title" className="mb-2 pr-10 text-xl font-bold text-neutral-900">{title}</h2>
        {step.name === 'code' && <EnterCodeStep onExpired={expire} onCode={async (code) => finish(await verifyCode(pending.ticket, code))} />}
        {step.name === 'setup' && <SetupStep ticket={pending.ticket} onCode={connect} onExpired={expire} onAlreadySetUp={askForCode} />}
        {step.name === 'codes' && <RecoveryCodes codes={step.codes} onSaved={leave} />}
        {step.name === 'expired' && (
          <>
            <p role="alert" className="mb-5 text-sm text-neutral-600">{t('auth:twoStep.expiredHint', 'For your safety, please sign in again.')}</p>
            <button type="button" onClick={signInAgain} className="w-full min-h-[48px] rounded-xl bg-primary text-white font-semibold hover:bg-primary-dark">
              {t('auth:twoStep.signInAgain', 'Sign in again')}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

/** Mounted once at the root; every way of signing in opens it through the store. */
const SecondStep: React.FC = () => {
  const pending = useSecondStepStore((store) => store.pending);
  return pending && <SecondStepDialog key={pending.ticket} pending={pending} />;
};

export default SecondStep;
