import React from 'react';
import { useTranslation } from 'react-i18next';
import type { EditFormData, EditListField } from '../../../domain/agentProfile';
import ServiceAreaMapPicker from '../ServiceAreaMapPicker';
import { inputCls } from './editInputClass';
import { TagInputRow } from './TagInputRow';

interface Props {
    editForm: EditFormData;
    setEditForm: React.Dispatch<React.SetStateAction<EditFormData>>;
    onAddArrayItem: (field: EditListField, value: string) => void;
    onRemoveArrayItem: (field: EditListField, index: number) => void;
    centerLat?: number | null;
    centerLng?: number | null;
}

/** Bio, years of experience, specializations, languages and the service areas on a map. */
const ProfileBasicsFields: React.FC<Props> = ({ editForm, setEditForm, onAddArrayItem, onRemoveArrayItem, centerLat, centerLng }) => {
    const { t } = useTranslation(['agents']);
    return (
        <>
            {/* Bio */}
            <section>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                    {t('profilePage.editModal.bio')}
                </label>
                <textarea
                    value={editForm.bio}
                    onChange={e => setEditForm({ ...editForm, bio: e.target.value })}
                    rows={4}
                    className={`${inputCls} resize-none`}
                    placeholder={t('profilePage.editModal.bioPlaceholder')}
                />
            </section>

            {/* Years of Experience */}
            <section>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                    {t('profilePage.editModal.yearsOfExperience')}
                </label>
                <input
                    type="number"
                    min="0"
                    value={editForm.yearsOfExperience}
                    onChange={e =>
                        setEditForm({
                            ...editForm,
                            yearsOfExperience: parseInt(e.target.value) || 0,
                        })
                    }
                    className={inputCls}
                />
            </section>

            {/* Specializations */}
            <section>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                    {t('profilePage.editModal.specializations')}
                </label>
                <TagInputRow
                    field="specializations"
                    tags={editForm.specializations}
                    placeholder={t('profilePage.editModal.addSpecialization')}
                    colorScheme={{ bg: 'bg-blue-100', text: 'text-blue-700', hover: 'text-blue-900' }}
                    onAddArrayItem={onAddArrayItem}
                    onRemoveArrayItem={onRemoveArrayItem}
                />
            </section>

            {/* Languages */}
            <section>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                    {t('profilePage.editModal.languages')}
                </label>
                <TagInputRow
                    field="languages"
                    tags={editForm.languages}
                    placeholder={t('profilePage.editModal.addLanguage')}
                    colorScheme={{ bg: 'bg-green-100', text: 'text-green-700', hover: 'text-green-900' }}
                    onAddArrayItem={onAddArrayItem}
                    onRemoveArrayItem={onRemoveArrayItem}
                />
            </section>

            {/* Service Areas */}
            <section>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                    {t('profilePage.editModal.serviceAreas')}
                </label>
                <ServiceAreaMapPicker
                    areas={editForm.serviceAreas}
                    onAdd={(name) => onAddArrayItem('serviceAreas', name)}
                    onRemove={(index) => onRemoveArrayItem('serviceAreas', index)}
                    centerLat={centerLat}
                    centerLng={centerLng}
                />
            </section>
        </>
    );
};

export default ProfileBasicsFields;
