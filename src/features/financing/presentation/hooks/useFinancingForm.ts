import { useCallback, useMemo, useState } from 'react';
import { parseLocaleNumber } from '../../domain/numberParsing';
import { validateSimpleForm, type DownPaymentBasis, type SimpleFormValues } from '../../domain/validation';
import type { ShareableScenario } from '../../domain/shareParams';

export const DEFAULT_DOWN_PCT = 20;
export const DEFAULT_YEARS = 25;
/** Illustrative only — the UI always says so and asks for the bank's rate. */
export const ILLUSTRATIVE_RATE_PCT = 3.2;

export interface FinancingFormInit {
  /** EUR price from the listing, or null when the user must enter one. */
  price: number | null;
  scenario?: ShareableScenario | null;
}

function initialValues(init: FinancingFormInit, num: (v: number) => string): SimpleFormValues {
  const s = init.scenario;
  return {
    price: s ? num(s.price) : init.price !== null ? num(init.price) : '',
    down: num(s ? s.downPct : DEFAULT_DOWN_PCT),
    downBasis: 'percent',
    years: String(s ? s.years : DEFAULT_YEARS),
    rate: num(s ? s.ratePct : ILLUSTRATIVE_RATE_PCT),
  };
}

/**
 * What the person typed, kept as text so a field can be empty or mid-edit.
 * `revision` changes on discrete actions (chips, reset, applying a scenario)
 * so results can show a brief refresh; typing does not change it.
 */
export function useFinancingForm(init: FinancingFormInit, num: (v: number) => string) {
  const [values, setValues] = useState<SimpleFormValues>(() => initialValues(init, num));
  const [revision, setRevision] = useState(0);
  const bump = useCallback(() => setRevision((r) => r + 1), []);

  const validation = useMemo(() => validateSimpleForm(values), [values]);
  const set = useCallback((patch: Partial<SimpleFormValues>) => setValues((v) => ({ ...v, ...patch })), []);

  const setDownPct = useCallback((pct: number) => { set({ down: num(pct), downBasis: 'percent' }); bump(); }, [set, bump, num]);
  const setYears = useCallback((years: number) => { set({ years: String(years) }); bump(); }, [set, bump]);

  /** Switch % ↔ € keeping the same amount of own money. */
  const setDownBasis = useCallback((basis: DownPaymentBasis) => {
    setValues((v) => {
      if (v.downBasis === basis) return v;
      const price = parseLocaleNumber(v.price, 'amount');
      const down = parseLocaleNumber(v.down, 'amount');
      if (price === null || price <= 0 || down === null) return { ...v, downBasis: basis };
      const next = basis === 'amount' ? (price * down) / 100 : (down / price) * 100;
      return { ...v, downBasis: basis, down: num(Math.round(next * 100) / 100) };
    });
    bump();
  }, [bump, num]);

  const reset = useCallback(() => { setValues(initialValues({ price: init.price }, num)); bump(); }, [init.price, num, bump]);
  const apply = useCallback((s: ShareableScenario) => { setValues(initialValues({ price: null, scenario: s }, num)); bump(); }, [num, bump]);

  return { values, validation, revision, set, setDownPct, setDownBasis, setYears, reset, apply };
}

export type FinancingForm = ReturnType<typeof useFinancingForm>;
