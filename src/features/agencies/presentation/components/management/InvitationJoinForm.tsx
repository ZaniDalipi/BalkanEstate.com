import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AgencyManagement } from '../../hooks/management/useAgencyManagement';
import JoinErrorAlert from './JoinErrorAlert';
import JoinFormActions from './JoinFormActions';

const FIELD = 'w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed text-sm';

/** Pick an agency and type its invitation code: sends a join request. */
const InvitationJoinForm: React.FC<{ m: AgencyManagement }> = ({ m }) => {
  const { t } = useTranslation(['agencies', 'common']);
  const { invitation, options, loading } = m;
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="agency-select" className="block text-sm font-medium text-gray-700 mb-2">
          {t('agencies:management.selectAgency', 'Select Agency')} <span className="text-red-500">*</span>
        </label>
        {options.loading ? (
          <div className="px-4 py-3 border border-gray-300 rounded-lg bg-white text-gray-500 text-sm animate-shimmer">
            {t('agencies:management.loadingAgencies', 'Loading agencies...')}
          </div>
        ) : (
          <select
            id="agency-select"
            value={invitation.agencyId}
            onChange={e => { invitation.setAgencyId(e.target.value); m.clearError(); }}
            disabled={loading}
            className={FIELD}
          >
            <option value="">{t('agencies:management.chooseAgency', '-- Choose an agency --')}</option>
            {options.agencies.map(agency => (
              <option key={agency._id} value={agency._id}>
                {agency.name} {agency.city ? `(${agency.city}${agency.country ? ', ' + agency.country : ''})` : ''}
              </option>
            ))}
          </select>
        )}
      </div>

      <div>
        <label htmlFor="invitation-code" className="block text-sm font-medium text-gray-700 mb-2">
          {t('agencies:management.agencyInvitationCode', 'Agency Invitation Code')} <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          id="invitation-code"
          value={invitation.code}
          onChange={e => { invitation.setCode(e.target.value.toUpperCase()); m.clearError(); }}
          disabled={loading}
          placeholder={t('agencies:management.invitationCodePlaceholder', 'e.g., AGY-BELGRAD-A1B2C3')}
          className={`${FIELD} font-mono`}
        />
        <p className="text-xs text-gray-600 mt-1">
          {t('agencies:management.enterInvitationCode', 'Enter the invitation code for the selected agency')}
        </p>
      </div>

      <JoinErrorAlert error={m.error} />

      <JoinFormActions
        busy={loading}
        submitDisabled={loading || !invitation.agencyId || !invitation.code.trim()}
        onCancel={m.cancel}
        onSubmit={invitation.submit}
        submitClassName="bg-blue-600 hover:bg-blue-700"
      >
        {loading ? t('agencies:management.verifyingSending', 'Verifying & Sending...') : t('agencies:management.sendJoinRequest', 'Send Join Request')}
      </JoinFormActions>
    </div>
  );
};

export default InvitationJoinForm;
