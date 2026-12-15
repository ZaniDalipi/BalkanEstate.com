import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DevelopmentFollow, FollowFilters, FollowPreferences } from '../../../../domain/types';
import { DEFAULT_FOLLOW_PREFS, followFilterProblem, parseFilterNumber } from '../../../../domain/followForm';

interface FollowFormDeps {
  /** The saved follow, once known: the form starts from it. */
  follow?: DevelopmentFollow;
  save: (body: { preferences: FollowPreferences; filters: FollowFilters }) => Promise<unknown>;
}

/** The follow card's alert preferences and match filters: hydrate, edit, validate, save. */
export function useFollowForm({ follow, save }: FollowFormDeps) {
  const { t } = useTranslation('developments');
  const [prefs, setPrefs] = useState<FollowPreferences>(DEFAULT_FOLLOW_PREFS);
  const [filters, setFilters] = useState<FollowFilters>({});
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Hydrate the form from the saved follow.
  useEffect(() => {
    if (follow) {
      setPrefs({ ...DEFAULT_FOLLOW_PREFS, ...follow.preferences });
      setFilters(follow.filters ?? {});
    }
  }, [follow]);

  const onSave = async (nextPrefs = prefs) => {
    setError(null);
    setSaved(false);
    const problem = followFilterProblem(filters);
    if (problem) {
      setError(t(problem));
      return;
    }
    try {
      await save({ preferences: nextPrefs, filters });
      setSaved(true);
    } catch {
      setError(t('errors.generic'));
    }
  };

  const setPref = (key: keyof FollowPreferences, on: boolean) => setPrefs((p) => ({ ...p, [key]: on }));
  const setFilter = (key: keyof FollowFilters, value: string) =>
    setFilters((prev) => ({ ...prev, [key]: parseFilterNumber(value) }));

  return { prefs, filters, error, saved, onSave, setPref, setFilter };
}

export type FollowForm = ReturnType<typeof useFollowForm>;
