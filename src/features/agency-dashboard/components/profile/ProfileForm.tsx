import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Agency } from '@/types';
import { BasicPart, LocationPart } from '@/src/features/agencies/components/edit/AgencyFormParts';
import { useAgencyForm } from '@/src/features/agencies/hooks/useAgencyForm';
import DialogButtons from '@/src/shared/components/ui/DialogButtons';
import { focusFirstMistake } from '@/src/shared/utils/focusFirstMistake';

interface ProfileFormProps {
  agency: Agency;
  /** The other members of the agency see it, but cannot change it. */
  canEdit: boolean;
}

const ProfileForm: React.FC<ProfileFormProps> = ({ agency, canEdit }) => {
  const { t } = useTranslation(['agencyDashboard', 'agencyDetails', 'common']);
  const [saved, setSaved] = useState(false);
  const { form, change, errors, problem, saving, save } = useAgencyForm(agency, () => setSaved(true));
  const parts = { form, errors, change: (next: Parameters<typeof change>[0]) => { setSaved(false); change(next); } };
  const body = useRef<HTMLFieldSetElement>(null);
  useEffect(() => { if (problem) focusFirstMistake(body.current); }, [problem]);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
      {!canEdit && <p className="mb-4 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">{t('common:achievements.notAllowed', 'Only the agency owner and its admins can change this.')}</p>}
      <fieldset ref={body} disabled={!canEdit || saving} className="min-w-0 space-y-8">
        <BasicPart {...parts} />
        <LocationPart {...parts} />
      </fieldset>
      {canEdit && (
        <div className="mt-6">
          {saved && <p role="status" className="mb-3 rounded-xl bg-green-50 px-3 py-2 text-sm text-green-800">{t('agencyDetails:messages.agencyUpdated', 'Agency updated successfully!')}</p>}
          <DialogButtons onSave={() => { setSaved(false); void save(); }} saving={saving} problem={problem} saveLabel={t('agencyDetails:editModal.saveChanges', 'Save Changes')} />
        </div>
      )}
    </div>
  );
};

export default ProfileForm;
