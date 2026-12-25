import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authKeys } from '@/src/features/auth/api/authKeys';
import CodeField from '@/src/features/auth/two-step/CodeField';
import { useCodeForm } from '@/src/features/auth/two-step/useCodeForm';
import { getUserTwoStep, resetUserTwoStep } from '../../api/userTwoStepApi';

const SHIMMER = 'animate-shimmer motion-reduce:animate-none bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 bg-[length:200%_100%]';

const ResetForm: React.FC<{ userId: string; onDone: () => void }> = ({ userId, onDone }) => {
  const { t } = useTranslation('admin');
  const form = useCodeForm('app', async (code) => { await resetUserTwoStep(userId, code); onDone(); });
  return (
    <div className="max-w-sm mt-3">
      <p className="mb-3 text-sm text-gray-600">
        {t('userDetail.twoStep.resetHint', 'For an admin who lost both phone and recovery codes. Make sure it is really them, then type the code from your own app. They are signed out and connect a new phone at the next sign-in.')}
      </p>
      <CodeField form={form} submitLabel={t('userDetail.twoStep.reset', 'Reset two-step sign-in')} autoFocus />
    </div>
  );
};

/** An admin account's two-step sign-in, and the reset only a super admin may do. */
export const UserTwoStep: React.FC<{ userId: string }> = ({ userId }) => {
  const { t } = useTranslation('admin');
  const queryClient = useQueryClient();
  const queryKey = authKeys.secondStepOf(userId);
  const { data, isLoading } = useQuery({ queryKey, queryFn: () => getUserTwoStep(userId), retry: false });
  const [isOpen, setIsOpen] = useState(false);

  if (isLoading) return <div data-testid="user-two-step-loading" className={`h-5 w-48 rounded ${SHIMMER}`} />;
  if (!data) return null;
  return (
    <div>
      <h4 className="font-medium text-gray-900 mb-1">{t('userDetail.twoStep.title', 'Two-step sign-in')}</h4>
      <p className="text-sm text-gray-600">{data.enabled ? t('userDetail.twoStep.on', 'Set up') : t('userDetail.twoStep.off', 'Not set up yet; asked for at the next sign-in')}</p>
      {data.mayReset && !isOpen && (
        <button type="button" onClick={() => setIsOpen(true)} className="min-h-[44px] mt-2 px-4 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50">
          {t('userDetail.twoStep.reset', 'Reset two-step sign-in')}
        </button>
      )}
      {data.mayReset && isOpen && <ResetForm userId={userId} onDone={() => { setIsOpen(false); void queryClient.invalidateQueries({ queryKey }); }} />}
    </div>
  );
};
