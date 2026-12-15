import React from 'react';
import AchievementsSection, { type Achievement } from '@/components/shared/AchievementsSection';
import { XMarkIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import EditBasicInfo from './EditBasicInfo';
import EditBusinessHours from './EditBusinessHours';
import EditExpertise from './EditExpertise';
import EditLocation from './EditLocation';
import EditSocial from './EditSocial';
import { SectionTitle, type EditSectionProps } from './editFields';

interface AgencyEditModalProps extends EditSectionProps {
  onClose: () => void;
  onSave: () => void;
  achievements: Achievement[];
  canEditAchievements: boolean;
  onAddAchievement: React.ComponentProps<typeof AchievementsSection>['onAdd'];
  onEditAchievement: React.ComponentProps<typeof AchievementsSection>['onEdit'];
  onDeleteAchievement: React.ComponentProps<typeof AchievementsSection>['onDelete'];
}

/** The admins' "Edit agency" dialog. */
const AgencyEditModal: React.FC<AgencyEditModalProps> = ({ form, setForm, onClose, onSave, ...achievements }) => {
  const t = useAgencyT();
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden shadow-2xl">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <SoftIcon name="pencil" className="w-10 h-10 flex-shrink-0" />
            <div>
              <h3 className="text-lg font-bold text-slate-900">{t('agencyDetails:editModal.title')}</h3>
              <p className="text-xs text-slate-500">{t('agencyDetails:editModal.subtitle', 'Update your agency information')}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition-colors">
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-8 overflow-y-auto max-h-[calc(90vh-140px)]">
          <EditBasicInfo form={form} setForm={setForm} />
          <EditLocation form={form} setForm={setForm} />
          <EditSocial form={form} setForm={setForm} />
          <EditExpertise form={form} setForm={setForm} />
          <EditBusinessHours form={form} setForm={setForm} />
          <div className="space-y-4 border-t border-slate-100 pt-6">
            <SectionTitle dot="bg-amber-500">{t('agencyDetails:editModal.achievements', 'Awards & Achievements')}</SectionTitle>
            <AchievementsSection
              achievements={achievements.achievements}
              isOwner={achievements.canEditAchievements}
              onAdd={achievements.onAddAchievement}
              onEdit={achievements.onEditAchievement}
              onDelete={achievements.onDeleteAchievement}
              entityType="agency"
              className="bg-slate-50 rounded-xl p-4"
            />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex gap-3 bg-slate-50">
          <button type="button" onClick={onClose} className="flex-1 px-5 py-2.5 border border-slate-200 text-slate-700 rounded-xl hover:bg-white font-medium transition-colors text-sm">
            {t('agencyDetails:common.cancel')}
          </button>
          <button type="button" onClick={onSave} className="flex-1 px-5 py-2.5 bg-primary text-white rounded-xl hover:bg-primary/90 font-medium transition-colors text-sm shadow-lg shadow-primary/25">
            {t('agencyDetails:editModal.saveChanges')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AgencyEditModal;
