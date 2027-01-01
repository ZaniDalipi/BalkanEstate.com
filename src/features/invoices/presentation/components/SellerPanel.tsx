import React from 'react';
import { useSeller } from '../hooks/useInvoices';
import { LoadFailed } from './LoadFailed';
import { SellerForm } from './SellerForm';

export const SellerPanel: React.FC = () => {
  const { data: seller, error, isFetching, refetch } = useSeller();
  if (seller !== undefined) return <SellerForm seller={seller} />;
  if (!error) return <div aria-busy="true" className="h-96 animate-shimmer rounded-2xl bg-gray-200 motion-reduce:animate-none" />;
  return <LoadFailed error={error} onRetry={() => void refetch()} isRetrying={isFetching} />;
};
