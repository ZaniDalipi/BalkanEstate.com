/**
 * Becoming an agent (or joining an agency): licence, agent id, phone, languages,
 * agency and invitation code. The checks before sending and what is sent.
 */

/** Countries that have licence validation rules on the backend, in the order the form lists them. */
export const AGENT_LICENSE_COUNTRIES = [
  { code: 'XK', label: 'Kosovo', flag: '🇽🇰' },
  { code: 'AL', label: 'Albania', flag: '🇦🇱' },
  { code: 'RS', label: 'Serbia', flag: '🇷🇸' },
  { code: 'MK', label: 'N. Macedonia', flag: '🇲🇰' },
  { code: 'BA', label: 'Bosnia & Herzegovina', flag: '🇧🇦' },
  { code: 'ME', label: 'Montenegro', flag: '🇲🇪' },
  { code: 'HR', label: 'Croatia', flag: '🇭🇷' },
  { code: 'SI', label: 'Slovenia', flag: '🇸🇮' },
  { code: 'BG', label: 'Bulgaria', flag: '🇧🇬' },
  { code: 'RO', label: 'Romania', flag: '🇷🇴' },
  { code: 'GR', label: 'Greece', flag: '🇬🇷' },
] as const;

export const AGENT_LANGUAGES = [
  'English', 'Serbian', 'Croatian', 'Slovenian', 'Bosnian', 'Macedonian',
  'Albanian', 'Montenegrin', 'Bulgarian', 'Romanian', 'Greek', 'Turkish',
  'Hungarian', 'German', 'Italian', 'French', 'Russian', 'Spanish',
];

/** What the form sends. */
export interface AgentLicenseData {
  licenseNumber: string;
  licenseCountry?: string;
  phone?: string;
  agencyInvitationCode?: string;
  agentId?: string;
  selectedAgencyId?: string;
  languages?: string[];
}

export interface AgentLicenseInput {
  phoneOnly: boolean;
  /** The agent already has a licence and an agent id: they are joining an agency. */
  joining: boolean;
  /** Pro (or already joining) may pick an agency. */
  canJoinAgency: boolean;
  noLicense: boolean;
  licenseNumber: string;
  licenseCountry: string;
  phoneCountryCode: string;
  /** The local number as typed (formatted). */
  phone: string;
  agentId: string;
  agency: string;
  invitationCode: string;
  languages: string[];
}

/** A problem with the form: the translation key in `modals`, with its English text when it has one. */
export interface LicenseFormProblem {
  key: string;
  fallback?: string;
}

const digitsOf = (phone: string) => phone.replace(/\D/g, '');

/** The full number: the country code and the digits, or '' when none were typed. */
export const fullPhone = (countryCode: string, phone: string): string => {
  const digits = digitsOf(phone);
  return digits ? `${countryCode}${digits}` : '';
};

/** A stored number split into its country code and local digits, from the codes the form offers. */
export const splitPhone = (stored: string | undefined, codes: readonly string[]): { code: string; local: string } | null => {
  if (!stored) return null;
  const code = codes.find(c => stored.startsWith(c));
  return code ? { code, local: digitsOf(stored.slice(code.length)) } : null;
};

const phoneProblem = (phone: string): LicenseFormProblem | null => {
  if (!phone.trim()) return { key: 'agentLicense.phoneRequired', fallback: 'Phone number is required' };
  const n = digitsOf(phone).length;
  if (n < 6 || n > 12) return { key: 'agentLicense.invalidPhone', fallback: 'Invalid phone number format' };
  return null;
};

/** The agency and invitation code the agent may send: none unless they can join one. */
const agencyChoice = (input: AgentLicenseInput) => ({
  agency: input.canJoinAgency ? input.agency : '',
  code: input.canJoinAgency ? input.invitationCode.trim() : '',
});

/** Why the form can't be sent yet, or null when it can. The phone is always required. */
export const agentLicenseProblem = (input: AgentLicenseInput): LicenseFormProblem | null => {
  if (input.phoneOnly) return phoneProblem(input.phone);
  if (!input.noLicense && input.licenseNumber.trim() && !input.licenseCountry) {
    return { key: 'agentLicense.countryRequired', fallback: 'Please select the country where your license was issued' };
  }
  const phone = phoneProblem(input.phone);
  if (phone) return phone;
  const { agency, code } = agencyChoice(input);
  if (agency && !code) return { key: 'agentLicense.invitationCodeRequired' };
  if (code && !agency) return { key: 'agentLicense.selectAgencyRequired' };
  return null;
};

/** What is sent: only the phone in phone-only mode; otherwise the licence when there is one, and the agency when allowed. */
export const agentLicensePayload = (input: AgentLicenseInput): AgentLicenseData => {
  const phone = fullPhone(input.phoneCountryCode, input.phone);
  if (input.phoneOnly) return { licenseNumber: '', phone };
  const hasLicense = !input.noLicense && !!input.licenseNumber.trim();
  const { agency, code } = agencyChoice(input);
  return {
    licenseNumber: hasLicense ? input.licenseNumber.trim() : '',
    licenseCountry: hasLicense ? (input.licenseCountry || undefined) : undefined,
    phone: phone || undefined,
    agencyInvitationCode: code || undefined,
    agentId: input.agentId.trim() || undefined,
    selectedAgencyId: agency || undefined,
    languages: input.languages.length > 0 ? input.languages : undefined,
  };
};
