import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { FieldCheck } from '@/src/shared/utils/validation';

/** A failed FieldCheck → its message in the visitor's language (undefined when it passed). */
export function useFieldCheckText(): (check: FieldCheck) => string | undefined {
  const { t } = useTranslation('common');
  return useCallback(
    (check: FieldCheck) => (check.isValid || !check.code
      ? undefined
      : t(`validation.${check.code}`, { defaultValue: check.error ?? '', ...check.params })),
    [t],
  );
}
