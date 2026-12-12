import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/constants';
import ConfirmationModal from '@/src/shared/components/ui/ConfirmationModal';
import { useEscapeLayer } from '@/src/shared/hooks/useEscapeLayer';
import { adaptAvatarToGender, randomAvatarOptions } from '../../domain/avatarChoices';
import { getDefaultAvatarOptions, type AvatarOptions } from '../../domain/avatarOptions';
import type { Gender } from '../../domain/accountUser';
import AvatarCreateTab from './AvatarCreateTab';
import AvatarUploadTab from './AvatarUploadTab';
import { useAvatarPhoto } from './useAvatarPhoto';

interface AvatarCustomizerProps {
  isOpen: boolean;
  onClose: () => void;
  gender?: Gender;
  currentAvatarOptions?: AvatarOptions | null;
  currentAvatarUrl?: string;
  onSaveAvatar: (options: AvatarOptions) => void;
  onUploadPhoto: (file: File) => void;
  isUploading?: boolean;
}

type Tab = 'create' | 'upload';
const TITLE_ID = 'avatar-customizer-title';
const tabClass = (active: boolean) => `flex-1 py-3 text-sm font-medium transition-all relative ${
  active ? 'text-primary bg-white/20' : 'text-neutral-500 hover:text-neutral-700 hover:bg-white/10'}`;

/** The avatar dialog: build a cartoon avatar, or upload a photo. Closing with changes asks first. */
const AvatarCustomizer: React.FC<AvatarCustomizerProps> = ({
  isOpen, onClose, gender, currentAvatarOptions, currentAvatarUrl, onSaveAvatar, onUploadPhoto, isUploading = false,
}) => {
  const { t } = useTranslation(['account', 'common']);
  const [tab, setTab] = useState<Tab>('create');
  const [options, setOptions] = useState<AvatarOptions>(currentAvatarOptions || getDefaultAvatarOptions(gender));
  const [confirmClose, setConfirmClose] = useState(false);
  const photo = useAvatarPhoto();
  const panelRef = useRef<HTMLDivElement>(null);

  // The saved avatar (or the default) for the profile's gender, whenever either changes.
  useEffect(() => {
    setOptions(currentAvatarOptions ? adaptAvatarToGender(currentAvatarOptions, gender) : getDefaultAvatarOptions(gender));
  }, [gender, currentAvatarOptions]);

  const requestClose = () => {
    if (isUploading) return;
    if (tab === 'create' || photo.file !== null) setConfirmClose(true);
    else onClose();
  };
  useEscapeLayer(panelRef, requestClose, isOpen && !confirmClose);

  if (!isOpen) return null;

  const change = <K extends keyof AvatarOptions>(key: K, value: AvatarOptions[K]) => setOptions(prev => ({ ...prev, [key]: value }));
  const uploadBlocked = !photo.file || isUploading;

  return createPortal(
    <>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={requestClose} />
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={TITLE_ID}
          className="relative bg-white/60 backdrop-blur-2xl rounded-3xl shadow-[0_8px_64px_rgba(0,0,0,0.18)] border border-white/40 w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col ring-1 ring-white/20 dialog-fit"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-white/30 bg-white/20">
            <h2 id={TITLE_ID} className="text-lg font-semibold text-neutral-800">{t('account:avatar.customizeYourAvatar')}</h2>
            <button
              type="button"
              onClick={requestClose}
              aria-label={t('common:close', 'Close')}
              className="p-2.5 -m-1 rounded-full hover:bg-white/40 backdrop-blur-sm transition-all"
            >
              <XMarkIcon className="w-5 h-5 text-neutral-500" />
            </button>
          </div>

          <div className="flex border-b border-white/30 bg-white/10" role="tablist">
            {(['create', 'upload'] as const).map(id => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={tabClass(tab === id)}>
                {t(id === 'create' ? 'account:avatar.createAvatar' : 'account:avatar.uploadPhoto')}
                {tab === id && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {tab === 'create'
              ? <AvatarCreateTab options={options} gender={gender} onChange={change} onRandomize={() => setOptions(randomAvatarOptions(gender, Math.random))} />
              : <AvatarUploadTab photo={photo} currentAvatarUrl={currentAvatarUrl} />}
          </div>

          <div className="px-6 py-4 border-t border-white/30 bg-white/20 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-medium text-neutral-700 bg-white/50 backdrop-blur-sm rounded-xl hover:bg-white/70 transition-all border border-white/40"
            >
              {t('common:cancel')}
            </button>
            {tab === 'create' ? (
              <button
                type="button"
                onClick={() => { onSaveAvatar(options); onClose(); }}
                className="px-5 py-2.5 text-sm font-medium text-white bg-primary/80 backdrop-blur-sm rounded-xl hover:bg-primary transition-all shadow-lg shadow-primary/20 border border-primary/30"
              >
                {t('account:avatar.saveAvatar')}
              </button>
            ) : (
              <button
                type="button"
                disabled={uploadBlocked}
                onClick={() => { if (photo.file) { onUploadPhoto(photo.file); onClose(); } }}
                className={`px-5 py-2.5 text-sm font-medium text-white rounded-xl shadow-lg transition-all backdrop-blur-sm border ${
                  uploadBlocked ? 'bg-neutral-300/60 cursor-not-allowed border-neutral-200/40' : 'bg-primary/80 hover:bg-primary shadow-primary/20 border-primary/30'
                }`}
              >
                {isUploading ? t('account:avatar.uploading') : t('account:avatar.uploadAndSave')}
              </button>
            )}
          </div>
        </div>
      </div>
      {/* After the dialog, so it stacks above it (same z-index). */}
      <ConfirmationModal
        isOpen={confirmClose}
        onClose={() => setConfirmClose(false)}
        onConfirm={() => { setConfirmClose(false); onClose(); }}
        title={t('common:ui.avatarCustomizer.discardChanges', 'Discard Changes?')}
        message={t('common:ui.avatarCustomizer.youHaveUnsavedAvatarChanges', 'You have unsaved avatar changes. Are you sure you want to close?')}
        confirmLabel={t('common:ui.avatarCustomizer.discard', 'Discard')}
        cancelLabel={t('common:ui.avatarCustomizer.keepEditing', 'Keep Editing')}
        type="danger"
        cancelPrimary
      />
    </>,
    document.body,
  );
};

export default AvatarCustomizer;
