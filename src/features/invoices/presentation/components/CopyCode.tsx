import React from 'react';
import { useCopyText } from '@/src/shared/hooks/useCopyText';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';

/** A code to read, select and copy. */
export const CopyCode: React.FC<{ code: string }> = ({ code }) => {
  const { t } = useInvoiceTexts();
  const { copied, failed, copy } = useCopyText();
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <code className="select-all rounded-md bg-white px-2 py-1 font-mono text-sm font-semibold tracking-wider text-gray-900 ring-1 ring-gray-200">{code}</code>
      <button type="button" onClick={() => void copy(code, code)} className="min-h-[44px] rounded-lg px-2 text-sm font-semibold text-blue-700 hover:bg-blue-50">
        {copied ? t('admin:invoices.copied', 'Copied') : t('admin:invoices.copy', 'Copy code')}
      </button>
      {failed && <span role="alert" className="text-xs text-amber-800">{t('admin:invoices.copyFailed', 'Select the code and copy it by hand.')}</span>}
    </span>
  );
};
