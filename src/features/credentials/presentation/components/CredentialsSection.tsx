import React from 'react';
import type { Credential, LicenseStatus } from '../../domain/credential';
import { useCredentialEditor } from '../hooks/useCredentialEditor';
import CredentialsHeader from './CredentialsHeader';
import CredentialsEmpty from './CredentialsEmpty';
import CredentialCard from './CredentialCard';
import SectionNotice from './SectionNotice';
import LicenseBanner from './license/LicenseBanner';
import CredentialDialog from './dialog/CredentialDialog';

interface CredentialsSectionProps {
  credentials: Credential[];
  isOwner: boolean;
  onCredentialsChange: (credentials: Credential[]) => void;
  className?: string;
  /** License verification status — pass to show license banner for agents */
  licenseStatus?: LicenseStatus;
  licenseNumber?: string;
  licenseCountry?: string;
  onLicenseSubmitted?: () => void;
}

/** An agent's credentials: the list for everyone; for the agent themself also the licence banner and add, edit and remove. */
const CredentialsSection: React.FC<CredentialsSectionProps> = ({
  credentials, isOwner, onCredentialsChange, className = '', licenseStatus, licenseNumber, licenseCountry, onLicenseSubmitted,
}) => {
  const editor = useCredentialEditor(credentials, onCredentialsChange);
  const onAdd = isOwner ? editor.openAdd : undefined;
  return (
    <div className={className}>
      <CredentialsHeader count={credentials.length} onAdd={onAdd} />
      {isOwner && licenseStatus !== undefined && (
        <LicenseBanner status={licenseStatus} licenseNumber={licenseNumber} licenseCountry={licenseCountry} onSubmitted={onLicenseSubmitted} />
      )}
      {editor.successMessage && <SectionNotice tone="success" message={editor.successMessage} />}
      {editor.submitError && !editor.dialogOpen && <SectionNotice tone="error" message={editor.submitError} />}
      {credentials.length === 0 ? (
        <CredentialsEmpty onAdd={onAdd} />
      ) : (
        <div className="space-y-3">
          {credentials.map((cred) => (
            <CredentialCard
              key={cred.id}
              credential={cred}
              deleting={editor.deletingId === cred.id}
              onEdit={isOwner ? editor.openEdit : undefined}
              onDelete={isOwner ? editor.remove : undefined}
            />
          ))}
        </div>
      )}
      {editor.dialogOpen && <CredentialDialog editor={editor} />}
    </div>
  );
};

export default CredentialsSection;
