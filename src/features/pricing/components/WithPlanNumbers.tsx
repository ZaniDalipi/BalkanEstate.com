import React from 'react';
import type { AllPlanNumbers } from '../domain/planNumbers';
import { usePlanNumbers } from '../hooks/usePlanNumbers';

interface Props {
  children: (numbers: AllPlanNumbers) => React.ReactNode;
  /** Shown when the numbers could not be loaded: a text without them, or nothing. */
  otherwise?: React.ReactNode;
}

/** A text that names what a plan allows. A placeholder while that loads, never an old number. */
const WithPlanNumbers: React.FC<Props> = ({ children, otherwise = null }) => {
  const { numbers, isLoading } = usePlanNumbers();
  if (numbers) return <span className="animate-fade-in motion-reduce:animate-none">{children(numbers)}</span>;
  if (!isLoading) return <>{otherwise}</>;
  return (
    <span data-testid="plan-numbers-loading" aria-hidden="true"
      className="inline-block h-4 w-3/4 max-w-xs animate-shimmer rounded bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 bg-[length:200%_100%] align-middle motion-reduce:animate-none" />
  );
};

export default WithPlanNumbers;
