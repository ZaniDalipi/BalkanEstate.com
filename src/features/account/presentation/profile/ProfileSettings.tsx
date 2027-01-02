import React from 'react';
import { useTranslation } from 'react-i18next';
import type { User } from '@/src/shared/types/models';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { AgentLicenseModal } from '@/src/features/credentials';
import { NotificationSettingsSection } from '@/src/features/notifications';
import { avatarForNewGender, parseAvatarOptions } from '../../domain/avatarOptions';
import type { Gender } from '../../domain/accountUser';
import { asksPhoneOnly, hasProSubscription, picksRole } from '../../domain/roles';
import ChangePasswordSection from '../security/ChangePasswordSection';
import AgentProfileFields from './agent/AgentProfileFields';
import AvatarSection from './AvatarSection';
import GenderSection from './GenderSection';
import PersonalInfoFields from './PersonalInfoFields';
import RoleSelector from './RoleSelector';
import { useAvatarActions } from './useAvatarActions';
import { useProfileForm } from './useProfileForm';
import { useRoleSwitch } from './useRoleSwitch';
import UserListingsSuggestions from './UserListingsSuggestions';

const SECTION = 'mt-8 border-t border-white/30 pt-8';

/** The Profile tab: role, picture, gender, personal details, an agent's details, then suggestions and settings. */
const ProfileSettings: React.FC<{ user: User; onLogout: () => void }> = ({ user, onLogout }) => {
  const { t } = useTranslation(['account']);
  const form = useProfileForm(user, onLogout);
  const roles = useRoleSwitch(user, form);
  const avatar = useAvatarActions(form.setFormData, form.setError);
  const { formData, setFormData } = form;

  const changeGender = (gender: Gender) => {
    const options = parseAvatarOptions(formData.avatarOptions);
    setFormData(prev => (options
      ? { ...prev, gender, avatarOptions: JSON.stringify(avatarForNewGender(options, gender)) }
      : { ...prev, gender }));
  };
  const closeDialog = (then?: () => void) => { roles.closeDialog(); then?.(); };

  return (
    <>
      <form onSubmit={form.save} className="space-y-8">
        {picksRole(user.role) && (
          <fieldset>
            <legend className="block text-sm font-medium text-neutral-700 mb-2">{t('roles.yourRole')}</legend>
            <RoleSelector selectedRole={formData.role} originalRole={user.role} agencyId={user.agencyId} agencyName={user.agencyName} onChange={roles.change} />
            {form.error && (
              <div role="alert" className="mt-3 p-3 bg-red-50/60 backdrop-blur-sm border border-red-200/50 rounded-xl text-sm text-red-600">{form.error}</div>
            )}
          </fieldset>
        )}
        <AvatarSection formData={formData} preview={avatar.preview} uploading={avatar.uploading} onSaveAvatar={avatar.saveOptions} onUploadPhoto={avatar.uploadPhoto} />
        <GenderSection gender={formData.gender} onChange={changeGender} />
        <PersonalInfoFields
          formData={formData} savedEmail={user.email} onChange={p => setFormData(prev => ({ ...prev, ...p }))}
          emailPassword={form.needsPasswordForEmail ? { value: form.emailPassword, onChange: form.setEmailPassword, error: form.emailPasswordError } : undefined}
        />
        {formData.role === 'agent' && (
          <AgentProfileFields formData={formData} setFormData={setFormData} agentForm={form.agentForm} setAgentForm={form.setAgentForm} />
        )}
        <div className="flex justify-end pt-4">
          <button type="submit" disabled={form.saving} className="px-6 py-2.5 bg-primary/80 backdrop-blur-sm text-white font-semibold rounded-xl shadow-lg hover:bg-primary transition-all border border-primary/30 w-36 disabled:opacity-50">
            {form.saving ? t('profile.saving') : (form.saved ? t('profile.saved') : t('profile.saveChanges'))}
          </button>
        </div>
      </form>

      {(user.role === 'agent' || user.role === 'private_seller') && (
        <div className={SECTION}>
          <h3 className="text-xl font-bold text-neutral-800 mb-4">{t('account:suggestions.title', 'Your Suggestions')}</h3>
          <UserListingsSuggestions userId={user.id} userName={user.name} userRole={user.role} agencyId={user.agencyId} agencyName={user.agencyName} />
        </div>
      )}
      <div className={SECTION}><NotificationSettingsSection /></div>
      <div className={SECTION}><ChangePasswordSection /></div>

      <AgentLicenseModal
        isOpen={roles.dialogOpen}
        onClose={() => closeDialog()}
        onSubmit={roles.submitDialog}
        currentLicenseNumber={user.licenseNumber}
        currentAgentId={user.agentId}
        currentPhone={user.phone}
        phoneOnly={asksPhoneOnly(roles.pendingRole, user)}
        hasProSubscription={hasProSubscription(user.subscription)}
        onNavigateToPricing={() => closeDialog(() => navigate(paths.pricing()))}
      />
    </>
  );
};

export default ProfileSettings;
