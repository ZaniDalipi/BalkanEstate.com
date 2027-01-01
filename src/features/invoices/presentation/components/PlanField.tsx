import React from 'react';
import { PlanSelect } from '@/src/features/admin/components/plans/PlanSelect';
import { useProducts } from '@/src/features/admin/hooks/useAdminData';
import type { Problem } from '../../domain/fields';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';

/** Which plan it is for; also gives the price the plan has now. */
export const PlanField: React.FC<{ value: string; problem?: Problem; onPick: (productId: string, price?: number) => void }> = ({ value, problem, onPick }) => {
  const { data: products = [], isLoading, isError, refetch } = useProducts();
  const texts = useInvoiceTexts();
  return (
    <div>
      <PlanSelect value={value} products={products} isLoading={isLoading} onRetry={isError ? () => void refetch() : undefined} describedBy={problem && 'invoice-plan-problem'}
        onChange={(productId) => onPick(productId, products.find((product) => product.productId === productId)?.price)} />
      {problem && <p id="invoice-plan-problem" role="alert" className="mt-1 text-sm text-red-600">{texts.problem(problem)}</p>}
    </div>
  );
};
