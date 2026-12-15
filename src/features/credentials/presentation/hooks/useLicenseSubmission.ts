import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getLicenseFormatHint, submitLicense } from '../../data/licenseApi';
import { credentialKeys } from '../../data/credentialKeys';
import { canSubmitLicense } from '../../domain/license';
import type { LicenseSubmitResponse } from '../../data/licenseApi';

/** The licence form on the agent's own credentials: number, country (with its format hint), and sending it for review. */
export function useLicenseSubmission(onSubmitted?: (result: LicenseSubmitResponse) => void) {
  const [showForm, setShowForm] = useState(false);
  const [licenseNumber, setNumber] = useState('');
  const [country, setCountry] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // The expected format for the chosen country; none when it can't be fetched.
  const hint = useQuery({
    queryKey: credentialKeys.licenseFormatHint(country),
    queryFn: () => getLicenseFormatHint(country),
    enabled: !!country,
    retry: false,
    placeholderData: undefined,
    select: (res) => res.formatHint,
  });

  const open = () => { setShowForm(true); setError(null); setSuccess(false); };
  const cancel = () => { setShowForm(false); setError(null); };
  const changeNumber = (value: string) => { setNumber(value); setError(null); };

  const submit = async () => {
    if (!canSubmitLicense(licenseNumber, country)) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await submitLicense({ licenseNumber: licenseNumber.trim(), country });
      setSuccess(true);
      setShowForm(false);
      onSubmitted?.(result);
    } catch (err) {
      setError((err as Error | null)?.message || 'Failed to submit license');
    } finally {
      setSubmitting(false);
    }
  };

  return {
    showForm, licenseNumber, country, formatHint: (country && hint.data) || '',
    submitting, error, success, canSubmit: canSubmitLicense(licenseNumber, country),
    open, cancel, changeNumber, changeCountry: setCountry, submit,
  };
}

export type LicenseSubmission = ReturnType<typeof useLicenseSubmission>;
