import { useState } from 'react';
import { asksStoreys, parseStoreys, type StoreysResult } from '../../../../domain/unitStoreys';

/**
 * The quick-add form's "Storeys" field: asked only for homes that can be more than one storey
 * (a zone's villas, townhouses, duplexes). `check()` gives the value to save, or shows why not.
 */
export const useStoreysField = (unitType: string, zone: boolean) => {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const asked = asksStoreys(unitType, zone);
  return {
    asked,
    text,
    error,
    change: (v: string) => {
      setText(v);
      setError(null);
    },
    check: (): StoreysResult => {
      const result: StoreysResult = asked ? parseStoreys(text) : { ok: true };
      setError(result.ok === false ? result.error : null);
      return result;
    },
  };
};
