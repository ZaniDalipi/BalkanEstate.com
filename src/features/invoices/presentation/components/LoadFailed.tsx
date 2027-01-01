import React from 'react';
import { Button } from '@/src/shared/components/ui/Button';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';

/** Why something could not be loaded, and trying again. */
export const LoadFailed: React.FC<{ error: unknown; onRetry: () => void; isRetrying?: boolean }> = ({ error, onRetry, isRetrying }) => {
  const { t, loadProblem } = useInvoiceTexts();
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <p className="flex-1 basis-56">{loadProblem(error)}</p>
      <Button variant="outline" className="bg-white" isLoading={isRetrying} onClick={onRetry}>{t('admin:invoices.retry', 'Try again')}</Button>
    </div>
  );
};
