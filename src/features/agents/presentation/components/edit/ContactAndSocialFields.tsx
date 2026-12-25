import React from 'react';
import { useTranslation } from 'react-i18next';
import type { EditFormData } from '../../../domain/agentProfile';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import { inputCls } from './editInputClass';

interface Props {
    editForm: EditFormData;
    setEditForm: React.Dispatch<React.SetStateAction<EditFormData>>;
}

/** The office phone and address, and the website and social links. */
const ContactAndSocialFields: React.FC<Props> = ({ editForm, setEditForm }) => {
    const { t } = useTranslation(['agents']);
    return (
        <>
            {/* Contact Information */}
            <section className="border-t pt-6">
                <h3 className="text-base font-semibold text-gray-900 mb-4">
                    {t('profilePage.editModal.contactInfo')}
                </h3>
                {/* Responsive grid: stacks on mobile, 2-col on sm+ */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            {t('profilePage.editModal.officePhone')}
                        </label>
                        <PhoneInput
                            value={editForm.officePhone}
                            onChange={fullPhone => setEditForm({ ...editForm, officePhone: fullPhone })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            {t('profilePage.editModal.officeAddress')}
                        </label>
                        <input
                            type="text"
                            value={editForm.officeAddress}
                            onChange={e =>
                                setEditForm({ ...editForm, officeAddress: e.target.value })
                            }
                            className={inputCls}
                            placeholder={t('profilePage.editModal.officeAddressPlaceholder')}
                        />
                    </div>
                </div>
            </section>

            {/* Social Links */}
            <section className="border-t pt-6">
                <h3 className="text-base font-semibold text-gray-900 mb-4">
                    {t('profilePage.editModal.socialLinks')}
                </h3>
                <div className="space-y-3">
                    {(
                        [
                            { key: 'websiteUrl' as keyof EditFormData, label: t('profilePage.editModal.website'), placeholder: 'https://www.yourwebsite.com' },
                            { key: 'facebookUrl' as keyof EditFormData, label: t('profilePage.editModal.facebook', 'Facebook'), placeholder: 'https://facebook.com/yourprofile' },
                            { key: 'instagramUrl' as keyof EditFormData, label: t('profilePage.editModal.instagram', 'Instagram'), placeholder: 'https://instagram.com/yourprofile' },
                            { key: 'linkedinUrl' as keyof EditFormData, label: t('profilePage.editModal.linkedin', 'LinkedIn'), placeholder: 'https://linkedin.com/in/yourprofile' },
                        ]
                    ).map(({ key, label, placeholder }) => (
                        <div key={key}>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                {label}
                            </label>
                            <input
                                type="url"
                                value={(editForm[key] as string) || ''}
                                onChange={e =>
                                    setEditForm({ ...editForm, [key]: e.target.value })
                                }
                                className={inputCls}
                                placeholder={placeholder}
                            />
                        </div>
                    ))}
                </div>
            </section>
        </>
    );
};

export default ContactAndSocialFields;
