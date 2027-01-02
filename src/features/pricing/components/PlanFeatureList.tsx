import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckIcon } from '@/constants';
import { translateAndReplacePlaceholders, type ProductValues } from '@/src/shared/utils/featurePlaceholders';

interface Props {
  /** The plan from the database; its own lines and numbers are shown. */
  product?: ProductValues & { features?: string[] };
  isLoading: boolean;
  /** Lines without numbers, for when the plan is not in the database. */
  otherwise: string[];
  className?: string;
  lineClass: string;
  iconClass: string;
}

/** What a plan includes, in the reader's language. */
const PlanFeatureList: React.FC<Props> = ({ product, isLoading, otherwise, className = 'mb-6', lineClass, iconClass }) => {
  const { t } = useTranslation(['pricing']);
  const lines = product?.features?.length ? product.features.map((feature) => translateAndReplacePlaceholders(feature, product, t)) : otherwise;
  if (isLoading) {
    return (
      <ul aria-busy="true" data-testid="plan-features-loading" className={`space-y-3 ${className}`}>
        {otherwise.map((line) => <li key={line} aria-hidden="true" className="h-5 w-4/5 animate-shimmer rounded bg-gradient-to-r from-neutral-200/60 via-neutral-100/40 to-neutral-200/60 bg-[length:200%_100%] motion-reduce:animate-none" />)}
      </ul>
    );
  }
  return (
    <ul className={`space-y-3 ${className}`}>
      {lines.map((line) => <li key={line} className={`flex items-center gap-2 text-sm ${lineClass}`}><CheckIcon className={`h-5 w-5 flex-shrink-0 ${iconClass}`} />{line}</li>)}
    </ul>
  );
};

export default PlanFeatureList;
