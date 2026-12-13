import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUpdateDevelopment } from '../../../hooks/useDevelopmentMutations';
import { useApiErrorText } from '../../../hooks/useApiErrorText';
import type { Development, UpdateDevelopmentPayload } from '../../../../domain/types';
import type { ProfileErrors } from '../../../../domain/validation/residenceProfileValidation';

interface Args<T> {
  development: Development;
  /** The editor's value for a residence as saved. */
  read: (d: Development) => T;
  /** Client checks: field path → i18n key. */
  validate: (value: T) => ProfileErrors;
  /** The one field this editor saves. */
  payload: (value: T) => UpdateDevelopmentPayload;
  /** The field's name: a server refusal under it goes next to its input. */
  field: string;
}

/**
 * One residence-profile editor's state. It saves only its own field, so two
 * people editing different parts never overwrite each other. Errors are shown
 * texts keyed by field path, from the client checks or from the server's
 * refusal (`code` + `field`); a refusal that names no field is `formError`.
 */
export function useProfileSection<T>({ development, read, validate, payload, field }: Args<T>) {
  const { t } = useTranslation('developments');
  const apiText = useApiErrorText();
  const { update, isLoading } = useUpdateDevelopment(development.id);
  const [baseline, setBaseline] = useState<Development>(development);
  const [value, setValue] = useState<T>(() => read(development));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const dirty = useMemo(() => JSON.stringify(payload(value)) !== JSON.stringify(payload(read(baseline))), [value, baseline, payload, read]);

  const change = (next: T) => {
    setValue(next);
    setSaved(false);
    setFormError(null);
    if (Object.keys(errors).length) setErrors({});
  };

  const save = async (): Promise<boolean> => {
    const found = validate(value);
    setErrors(Object.fromEntries(Object.entries(found).map(([k, key]) => [k, t(key)])));
    setFormError(null);
    if (Object.keys(found).length > 0) return false;
    try {
      const { development: next } = await update(payload(value));
      setBaseline(next);
      setValue(read(next));
      setSaved(true);
      return true;
    } catch (err) {
      const described = apiText.describe(err);
      if (described.field && (described.field === field || described.field.startsWith(`${field}.`))) {
        setErrors({ [described.field]: described.text });
      } else {
        setFormError(described.text);
      }
      return false;
    }
  };

  const discard = () => {
    setValue(read(baseline));
    setErrors({});
    setFormError(null);
  };

  return { value, change, errors, formError, dirty, saved, saving: isLoading, save, discard, baseline };
}
