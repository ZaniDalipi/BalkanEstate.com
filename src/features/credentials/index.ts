/**
 * credentials: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { getAgentPublicCredentials, getCredentials } from './data/credentialApi';
export type { Credential, CredentialStatus, CredentialType, LicenseStatus } from './domain/credential';
export { getLicenseFormatHint, submitLicense } from './data/licenseApi';
export type { AgentLicenseData } from './domain/agentLicenseForm';
export { default as CredentialsSection } from './presentation/components/CredentialsSection';
export { default as AgentLicenseModal } from './presentation/components/agentLicense/AgentLicenseModal';
export { LICENSE_COUNTRIES } from './domain/license';
export { useLicenseSubmission, type LicenseSubmission } from './presentation/hooks/useLicenseSubmission';
