import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { Agency } from '@/types';
import { AchievementsSection } from '@/src/features/achievements';
import DialogButtons from '@/src/shared/components/ui/DialogButtons';
import DialogFrame from '@/src/shared/components/ui/DialogFrame';
import { focusFirstMistake } from '@/src/shared/utils/focusFirstMistake';
import { useAgencyForm } from '../../hooks/useAgencyForm';
import { BasicPart, ExpertisePart, HoursPart, LocationPart, SocialPart } from './AgencyFormParts';
import { useAskBeforeClosing } from '@/src/shared/hooks/useAskBeforeClosing';
import { useChangedSinceOpen } from '@/src/shared/hooks/useChangedSinceOpen';

interface Props {
  agency: Agency;
  onSaved: (changed: Partial<Agency>) => void;
  onClose: () => void;
}

/** Everything the owner and the admins of an agency can change about its page. Achievements are saved on their own, each at once. */
const EditAgencyDialog: React.FC<Props> = ({ agency, onSaved, onClose }) => {
  const { t } = useTranslation(['agencyDetails']);
  const { form, change, errors, problem, saving, save } = useAgencyForm(agency, onSaved);
  const { changed } = useChangedSinceOpen(form);
  const { requestClose, question } = useAskBeforeClosing(changed, onClose);
  const parts = { form, errors, change };
  const body = useRef<HTMLDivElement>(null);

  // To the first field that is not right
  useEffect(() => {
    if (Object.values(errors).some(Boolean)) focusFirstMistake(body.current);
    // Only when they were checked, which is when `problem` appears; not while one is being corrected
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problem]);

  return (
    <DialogFrame wide busy={saving} onClose={requestClose} title={t('agencyDetails:editModal.title', 'Edit Agency')} subtitle={t('agencyDetails:editModal.subtitle', 'Update your agency information')}
      footer={<DialogButtons onCancel={requestClose} onSave={() => void save()} saving={saving} problem={problem} saveLabel={t('agencyDetails:editModal.saveChanges', 'Save Changes')} />}>
      <div ref={body} className="space-y-8">
        <BasicPart {...parts} />
        <LocationPart {...parts} />
        <SocialPart {...parts} />
        <ExpertisePart {...parts} />
        <HoursPart {...parts} />
        <AchievementsSection owner={{ kind: 'agency', id: String(agency._id) }} canEdit className="border-t border-slate-100 pt-6" />
        {question}
      </div>
    </DialogFrame>
  );
};

export default EditAgencyDialog;
