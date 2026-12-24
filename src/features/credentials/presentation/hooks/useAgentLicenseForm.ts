import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { agencyKeys, getAgencies } from '@/src/features/agencies';
import { ALL_PHONE_COUNTRY_CODES, formatPhoneNumber } from '@/src/shared/constants/phoneCountryCodes';
import {
  agentLicensePayload, agentLicenseProblem, splitPhone, type AgentLicenseData, type AgentLicenseInput,
} from '../../domain/agentLicenseForm';

export interface AgentLicenseFormOptions {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: AgentLicenseData) => Promise<void>;
  currentLicenseNumber?: string;
  currentAgentId?: string;
  currentPhone?: string;
  phoneOnly: boolean;
  hasProSubscription: boolean;
}

const CODES = ALL_PHONE_COUNTRY_CODES.map(cc => cc.code);

/** The become-an-agent form: its fields, the agencies to choose from, sending it, and closing it. */
export function useAgentLicenseForm(o: AgentLicenseFormOptions) {
  const { t } = useTranslation(['modals']);
  const joining = Boolean(o.currentLicenseNumber && o.currentAgentId);
  const [initialPhone] = useState(() => splitPhone(o.currentPhone, CODES));
  const [licenseNumber, setLicenseNumber] = useState(o.currentLicenseNumber || '');
  const [licenseCountry, setLicenseCountry] = useState('');
  const [phoneCountryCode, setPhoneCountryCode] = useState(initialPhone?.code ?? CODES[0]);
  const [phone, setPhone] = useState(initialPhone ? formatPhoneNumber(initialPhone.code, initialPhone.local) : '');
  const [invitationCode, setInvitationCode] = useState('');
  const [agentId, setAgentId] = useState(o.currentAgentId || '');
  const [agency, setAgency] = useState('');
  const [languages, setLanguages] = useState<string[]>(['English']);
  const [noLicense, setNoLicense] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // The agencies to join, fetched once the dialog opens.
  const agencies = useQuery({
    queryKey: agencyKeys.list({ limit: 100 }),
    queryFn: ({ signal }) => getAgencies({ limit: 100 }, signal),
    enabled: o.isOpen && !o.phoneOnly,
    placeholderData: undefined,
    select: (res) => res.agencies || [],
  });

  const input: AgentLicenseInput = {
    phoneOnly: o.phoneOnly, joining, canJoinAgency: o.hasProSubscription || joining, noLicense,
    licenseNumber, licenseCountry, phoneCountryCode, phone, agentId, agency, invitationCode, languages,
  };

  /** Clears what was typed (a joining agent keeps their licence and id). */
  const reset = () => {
    if (!joining) { setLicenseNumber(''); setLicenseCountry(''); setAgentId(''); }
    setInvitationCode('');
    setAgency('');
    setError('');
  };

  const close = () => {
    if (isSubmitting) return;
    reset();
    o.onClose();
  };

  const submit = async () => {
    const problem = agentLicenseProblem(input);
    if (problem) { setError(t(`modals:${problem.key}`, problem.fallback ?? '')); return; }
    setError('');
    setIsSubmitting(true);
    try {
      await o.onSubmit(agentLicensePayload(input));
      if (!o.phoneOnly) reset();
      setError('');
      o.onClose();
    } catch (err) {
      const fallback = o.phoneOnly ? 'Failed to save phone number.' : 'Failed to verify license. Please check your information and try again.';
      setError(err instanceof Error ? err.message : fallback);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    joining, input, error, isSubmitting,
    agencies: agencies.data ?? [], loadingAgencies: agencies.isLoading,
    setLicenseNumber, setAgentId,
    setLicenseCountry: (code: string) => { setLicenseCountry(code); setError(''); },
    setAgency: (id: string) => { setAgency(id); setError(''); },
    setInvitationCode: (code: string) => setInvitationCode(code.toUpperCase()),
    setNoLicense: (on: boolean) => {
      setNoLicense(on);
      if (on) { setLicenseNumber(''); setLicenseCountry(''); setError(''); }
    },
    toggleLanguage: (lang: string) => setLanguages(prev => (prev.includes(lang) ? prev.filter(l => l !== lang) : [...prev, lang])),
    setPhoneCountryCode: (code: string) => {
      setPhoneCountryCode(code);
      if (phone) setPhone(formatPhoneNumber(code, phone.replace(/\D/g, '')));
    },
    setPhone: (typed: string) => setPhone(formatPhoneNumber(phoneCountryCode, typed.replace(/\D/g, ''))),
    close, submit,
  };
}

export type AgentLicenseForm = ReturnType<typeof useAgentLicenseForm>;
