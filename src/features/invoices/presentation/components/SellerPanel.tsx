import React from 'react';
import { Button } from '@/src/shared/components/ui/Button';
import { useSeller } from '../hooks/useInvoices';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';
import { SellerForm } from './SellerForm';

export const SellerPanel: React.FC = () => {
  const { t } = useInvoiceTexts();
  const { data: seller, isError, refetch } = useSeller();
  if (seller !== undefined) return <SellerForm seller={seller} />;
  if (!isError) return <div aria-busy="true" className="h-96 animate-shimmer rounded-2xl bg-gray-200 motion-reduce:animate-none" />;
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <p>{t('admin:invoices.refusals.other', 'This did not work. Check your connection and try again.')}</p>
      <Button variant="outline" className="bg-white" onClick={() => void refetch()}>{t('admin:invoices.retry', 'Try again')}</Button>
    </div>
  );
};
