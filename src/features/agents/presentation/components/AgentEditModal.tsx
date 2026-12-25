import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import { AchievementsSection } from '@/src/features/achievements';
import type { Achievement } from '@/src/features/achievements';
import { CredentialsSection } from '@/src/features/credentials';
import { Credential } from '@/src/features/credentials';
import { EditFormData, EditListField } from '../../domain/agentProfile';
import ProfileBasicsFields from './edit/ProfileBasicsFields';
import ContactAndSocialFields from './edit/ContactAndSocialFields';
import EditModalFooter from './edit/EditModalFooter';

interface AgentEditModalProps {
    isOpen: boolean;
    onClose: () => void;
    editForm: EditFormData;
    setEditForm: React.Dispatch<React.SetStateAction<EditFormData>>;
    isSavingProfile: boolean;
    agentAchievements: Achievement[];
    onSaveProfile: (e: React.FormEvent | React.MouseEvent) => void;
    onAddArrayItem: (field: EditListField, value: string) => void;
    onRemoveArrayItem: (field: EditListField, index: number) => void;
    centerLat?: number | null;
    centerLng?: number | null;
    onAddAchievement: (achievement: Omit<Achievement, 'id' | 'createdAt' | 'isVerified'>) => Promise<void>;
    onEditAchievement: (id: string, achievement: Partial<Achievement>) => Promise<void>;
    onDeleteAchievement: (id: string) => Promise<void>;
    agentCredentials: Credential[];
    onCredentialsChange: (credentials: Credential[]) => void;
    licenseStatus?: 'none' | 'pending' | 'verified' | 'rejected';
    licenseNumber?: string;
    licenseCountry?: string;
    onLicenseSubmitted?: () => void;
}

const AgentEditModal: React.FC<AgentEditModalProps> = ({
    isOpen,
    onClose,
    editForm,
    setEditForm,
    isSavingProfile,
    agentAchievements,
    onSaveProfile,
    onAddArrayItem,
    onRemoveArrayItem,
    onAddAchievement,
    onEditAchievement,
    onDeleteAchievement,
    agentCredentials,
    onCredentialsChange,
    licenseStatus,
    licenseNumber,
    licenseCountry,
    onLicenseSubmitted,
    centerLat,
    centerLng,
}) => {
    const { t } = useTranslation(['agents']);

    // Lock body scroll while modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
            return () => { document.body.style.overflow = ''; };
        }
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        /*
         * Overlay:
         *  - Mobile  (< sm) : fullscreen, no padding
         *  - Tablet  (sm)   : centered sheet with padding, max-w-xl
         *  - Desktop (md+)  : centered dialog, max-w-2xl
         */
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-stretch sm:items-center justify-center sm:p-4">
            <div
                className="
                    bg-white flex flex-col w-full h-full
                    sm:rounded-2xl sm:h-auto sm:max-w-xl sm:max-h-[90vh]
                    md:max-w-2xl
                    shadow-lg overflow-hidden
                "
            >
                {/* ── Sticky Header ──────────────────────────────── */}
                <div className="sticky top-0 bg-white border-b border-gray-200 px-4 sm:px-6 py-4 flex items-center justify-between z-10 flex-shrink-0">
                    <div className="min-w-0">
                        <h2 className="text-lg font-bold text-gray-900 leading-tight">
                            {t('profilePage.editModal.title')}
                        </h2>
                        <p className="text-xs text-gray-400 mt-0.5 hidden sm:block">
                            {t('profilePage.editModal.subtitle', 'Update your agent profile details')}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-gray-100 rounded-xl transition-colors ml-3 flex-shrink-0"
                        aria-label={t('agents:ui.agentEditModal.close', 'Close')}
                    >
                        <XMarkIcon className="w-5 h-5 text-gray-500" />
                    </button>
                </div>

                {/* ── Scrollable Body ────────────────────────────── */}
                <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-6">
                    <ProfileBasicsFields
                        editForm={editForm}
                        setEditForm={setEditForm}
                        onAddArrayItem={onAddArrayItem}
                        onRemoveArrayItem={onRemoveArrayItem}
                        centerLat={centerLat}
                        centerLng={centerLng}
                    />

                    <ContactAndSocialFields editForm={editForm} setEditForm={setEditForm} />

                    {/* Professional Certifications */}
                    <section className="border-t border-gray-200 pt-6">
                        <CredentialsSection
                            credentials={agentCredentials}
                            isOwner={true}
                            onCredentialsChange={onCredentialsChange}
                            className=""
                            licenseStatus={licenseStatus}
                            licenseNumber={licenseNumber}
                            licenseCountry={licenseCountry}
                            onLicenseSubmitted={onLicenseSubmitted}
                        />
                    </section>

                    {/* Awards & Achievements */}
                    <section className="border-t border-gray-200 pt-6">
                        <h3 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
                            {t('profilePage.editModal.achievements', 'Awards & Achievements')}
                        </h3>
                        <AchievementsSection
                            achievements={agentAchievements}
                            isOwner={true}
                            onAdd={onAddAchievement}
                            onEdit={onEditAchievement}
                            onDelete={onDeleteAchievement}
                            entityType="agent"
                            className="bg-gray-50 rounded-xl p-4"
                        />
                    </section>
                </div>

                {/* ── Sticky Footer – action buttons ─────────────── */}
                <EditModalFooter onClose={onClose} onSaveProfile={onSaveProfile} isSavingProfile={isSavingProfile} />
            </div>
        </div>
    );
};

export default AgentEditModal;
