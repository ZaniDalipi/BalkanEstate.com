import { useState } from 'react';
import { readApiError } from '@/src/features/developments/utils/apiError';
import { problemsWith, type Check, type Problems } from '../../domain/fields';
import { useInvoiceTexts } from './useInvoiceTexts';

/** What was typed, what is wrong with it, and sending it: the same for every invoice form. */
export function useInvoiceForm<K extends string>(start: Record<K, string>) {
  const { refusal } = useInvoiceTexts();
  const [values, setValues] = useState(start);
  const [problems, setProblems] = useState<Problems<K>>({});
  const [failure, setFailure] = useState<string>();
  const [isSending, setIsSending] = useState(false);

  const edit = (changed: Partial<Record<K, string>>): void => {
    setValues((now) => ({ ...now, ...changed }));
    setProblems((now) => Object.fromEntries(Object.entries(now).filter(([key]) => !(key in changed))) as Problems<K>);
    setFailure(undefined);
  };

  /** Checks the fields that count now, then sends. A refusal goes next to its field when it has one. */
  const submit = async (checks: Partial<Record<K, Check>>, send: () => Promise<void>): Promise<void> => {
    const found = problemsWith(values, checks);
    setProblems(found);
    setFailure(undefined);
    if (Object.keys(found).length > 0) return;
    setIsSending(true);
    try {
      await send();
    } catch (error) {
      const { field } = readApiError(error);
      if (field && field in checks) setProblems({ [field]: 'refused' } as Problems<K>);
      setFailure(refusal(error));
    } finally {
      setIsSending(false);
    }
  };
  return { values, problems, failure, isSending, edit, submit };
}
