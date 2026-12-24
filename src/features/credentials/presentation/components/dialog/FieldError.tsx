import React from 'react';
import { useTranslation } from 'react-i18next';
import { ExclamationTriangleIcon } from '@/src/shared/icons';
import type { FieldProblem } from '../../../domain/credentialForm';

/** The reason a field can't be saved, under the field. */
const FieldError: React.FC<{ id: string; problem?: FieldProblem }> = ({ id, problem }) => {
  const { t } = useTranslation(['agents']);
  if (!problem) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-xs text-red-500 font-medium flex items-center gap-1">
      <ExclamationTriangleIcon className="w-3.5 h-3.5" />
      {t(problem.key, problem.fallback)}
    </p>
  );
};

export default FieldError;
