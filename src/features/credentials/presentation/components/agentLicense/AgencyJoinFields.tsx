import React from 'react';
import { useTranslation } from 'react-i18next';
import { Building2, ChevronDown, KeyRound, Sparkles } from 'lucide-react';
import type { AgentLicenseForm } from '../../hooks/useAgentLicenseForm';
import ModalField, { INPUT_CLS } from './ModalField';
import OptionalTag from './OptionalTag';

interface Props {
  form: AgentLicenseForm;
  hasProSubscription: boolean;
  onNavigateToPricing?: () => void;
}

/** The agency to join and its invitation code; without Pro (and not joining) they are dimmed and Pro is offered. */
const AgencyJoinFields: React.FC<Props> = ({ form, hasProSubscription, onNavigateToPricing }) => {
  const { t } = useTranslation(['modals']);
  const { joining, isSubmitting } = form;
  const locked = !hasProSubscription && !joining;
  return (
    <>
      {locked && (
        <div className="flex flex-wrap items-center gap-2 px-3.5 py-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700 font-medium">
          <Sparkles className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
          <span>{t('modals:agentLicense.proRequiredForAgency', 'Pro subscription required to join an agency. Upgrade to Pro first, or register as an independent agent.')}</span>
          {onNavigateToPricing && (
            <button type="button" onClick={onNavigateToPricing} className="inline-flex items-center gap-0.5 text-blue-600 hover:text-blue-800 font-semibold transition-colors">
              {t('modals:agentLicense.viewPlans', 'View Plans')}
              <ChevronDown className="w-3 h-3 -rotate-90" />
            </button>
          )}
        </div>
      )}
      <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${locked ? 'opacity-40 pointer-events-none' : ''}`}>
        <ModalField id="agencySelect" label={t('modals:agentLicense.selectAgency')} icon={<Building2 className="w-3 h-3" />} required={joining}
          hint={joining ? t('modals:agentLicense.chooseAgency') : t('modals:agentLicense.selectAgencyOrIndependent')}>
          {form.loadingAgencies ? (
            <div className={`${INPUT_CLS} flex items-center gap-2 text-gray-300`}>
              <div className="w-3.5 h-3.5 border-2 border-gray-200 border-t-blue-400 rounded-full animate-spin flex-shrink-0" />
              {t('modals:agentLicense.loadingAgencies')}
            </div>
          ) : (
            <div className="relative">
              <select id="agencySelect" value={form.input.agency} onChange={(e) => form.setAgency(e.target.value)}
                disabled={isSubmitting || locked} required={joining} className={`${INPUT_CLS} appearance-none pr-8`}>
                <option value="">{joining ? t('modals:agentLicense.selectAnAgency') : t('modals:agentLicense.independentAgent')}</option>
                {form.agencies.map(a => (
                  <option key={a._id} value={a._id}>{a.name} ({a.city || t('modals:agentLicense.locationNA')})</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-300 pointer-events-none" />
            </div>
          )}
        </ModalField>
        <ModalField id="agencyInvitationCode" label={t('modals:agentLicense.invitationCode')} icon={<KeyRound className="w-3 h-3" />} required={joining}
          hint={joining ? t('modals:agentLicense.enterInvitationCode') : t('modals:agentLicense.leaveEmptyForIndependent')}>
          <div className="relative">
            <input type="text" id="agencyInvitationCode" value={form.input.invitationCode} onChange={(e) => form.setInvitationCode(e.target.value)}
              disabled={isSubmitting || locked} placeholder={t('modals:agentLicense.invitationCodePlaceholder')}
              className={`${INPUT_CLS} font-mono tracking-widest`} required={joining} />
            {!joining && <OptionalTag />}
          </div>
        </ModalField>
      </div>
    </>
  );
};

export default AgencyJoinFields;
