import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import type { User } from '@/src/shared/types/models';
import { AgencyManagementSection, getSignedInUser } from '@/src/features/agencies';
import { SoftIcon } from '@/src/shared/illustrations';
import { openAgencyPage } from '../../openAgencyPage';
import { FLOATING_INPUT, FLOATING_LABEL } from '../profileStyles';

interface Props {
  formData: User;
  setFormData: React.Dispatch<React.SetStateAction<User>>;
}

/** The agent's agency (join, leave, manage), its name with a link to its page, and the agent id. */
const AgencyFields: React.FC<Props> = ({ formData, setFormData }) => {
  const { t } = useTranslation(['account']);
  const { dispatch } = useAppContext();

  // After joining or leaving, the signed-in user is read again instead of reloading the page.
  const reloadUser = async () => {
    try {
      const { user } = await getSignedInUser();
      if (!user) return;
      dispatch({ type: 'UPDATE_USER', payload: user });
      setFormData(user);
    } catch {
      // The page keeps what it shows.
    }
  };

  return (
    <>
      <AgencyManagementSection currentUser={formData} onAgencyChange={() => void reloadUser()} />
      <div className="relative">
        <div className="relative">
          <input type="text" id="agencyName" value={formData.agencyName || t('agent.independentAgent')} className={FLOATING_INPUT} placeholder=" " disabled title={t('agent.agencyCannotChange')} />
          <label htmlFor="agencyName" className={FLOATING_LABEL}>{t('agent.agencyName')}</label>
        </div>
        {formData.agencyId && (
          <button
            type="button"
            onClick={() => void openAgencyPage(formData.agencyId)}
            className="mt-2 text-sm text-primary hover:text-primary-dark font-semibold flex items-center gap-1 bg-white/30 backdrop-blur-sm px-3 py-1 rounded-lg border border-white/40 hover:bg-white/50 transition-all"
          >
            <SoftIcon name="building" className="w-5 h-5" />
            {t('agent.viewAgencyDetails')}
          </button>
        )}
      </div>
      <div className="relative">
        <input type="text" id="agentId" value={formData.agentId || ''} className={FLOATING_INPUT} placeholder=" " disabled title={t('agent.agentIdCannotChange')} />
        <label htmlFor="agentId" className={FLOATING_LABEL}>{t('agent.agentId')}</label>
      </div>
    </>
  );
};

export default AgencyFields;
