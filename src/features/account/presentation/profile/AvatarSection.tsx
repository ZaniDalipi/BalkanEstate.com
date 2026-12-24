import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import DefaultAvatar from '@/src/shared/components/avatar/DefaultAvatar';
import type { User } from '@/src/shared/types/models';
import { SoftIcon } from '@/src/shared/illustrations';
import { parseAvatarOptions, type AvatarOptions } from '../../domain/avatarOptions';
import AvatarCustomizer from '../avatar/AvatarCustomizer';

interface Props {
  formData: User;
  preview: string | null;
  uploading: boolean;
  onSaveAvatar: (options: AvatarOptions) => void;
  onUploadPhoto: (file: File) => void;
}

/** The profile picture (photo or built avatar) and the button that opens the avatar dialog. */
const AvatarSection: React.FC<Props> = ({ formData, preview, uploading, onSaveAvatar, onUploadPhoto }) => {
  const { t } = useTranslation(['account']);
  const [open, setOpen] = useState(false);
  const photo = preview || formData.avatarUrl;

  return (
    <fieldset className="border-t border-white/30 pt-6">
      <legend className="block text-sm font-medium text-neutral-600 mb-4">{t('profile.profilePicture')}</legend>
      <div className="flex items-center gap-6 bg-white/20 backdrop-blur-sm rounded-2xl p-5 border border-white/30">
        <div className="relative w-28 h-28 flex-shrink-0">
          {photo ? (
            <div className="relative w-full h-full">
              <div className="absolute inset-1 rounded-full bg-gradient-to-b from-neutral-300/50 to-neutral-400/30 blur-xl translate-y-2 scale-95" />
              <div className="relative w-full h-full rounded-full overflow-hidden border-[3px] border-white/70 shadow-[0_6px_24px_rgba(0,0,0,0.18),inset_0_-2px_6px_rgba(0,0,0,0.08)]">
                <img src={photo} alt={t('account:ui.myAccountPage.avatar', 'Avatar')} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white/30 via-transparent to-transparent pointer-events-none" />
              </div>
            </div>
          ) : (
            <DefaultAvatar gender={formData.gender} seed={formData.id || formData.name} avatarOptions={formData.avatarOptions} show3d />
          )}
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full backdrop-blur-sm">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
            </div>
          )}
        </div>
        <div className="flex-1">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary/80 backdrop-blur-sm text-white font-semibold rounded-xl shadow-lg hover:bg-primary transition-all border border-primary/30"
          >
            <SoftIcon name="pencil" className="w-5 h-5" />
            {t('profile.customizeAvatar', 'Customize Avatar')}
          </button>
          <p className="text-xs text-neutral-500 mt-2.5">{t('profile.avatarDescription', 'Create a custom character or upload your own photo')}</p>
        </div>
      </div>
      <AvatarCustomizer
        isOpen={open}
        onClose={() => setOpen(false)}
        gender={formData.gender}
        currentAvatarOptions={parseAvatarOptions(formData.avatarOptions)}
        currentAvatarUrl={formData.avatarUrl}
        onSaveAvatar={onSaveAvatar}
        onUploadPhoto={onUploadPhoto}
        isUploading={uploading}
      />
    </fieldset>
  );
};

export default AvatarSection;
