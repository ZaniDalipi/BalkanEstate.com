import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useAppContext } from '@/context/AppContext';
import { agentsNearQuery } from '@/src/features/agents/domain/agentPlace';
import { valuedPlace } from '../../../domain/valuationAnswers';
import type { ValuationV2 } from '../../../domain/valuationV2Types';
import { useAgentRecommendations, useValuationAlert } from '../../hooks/useValuationV2';
import { useValuationAnalytics } from '../../hooks/useValuationAnalytics';
import { GLASS_BUTTON, GLASS_CARD, PRIMARY_BUTTON, SHIMMER } from '../styles';
import { AgentCard } from './AgentCard';
import { ConsultationDialog } from './ConsultationDialog';
import { SentConfirmation } from './SentConfirmation';

interface Props { valuation: ValuationV2; consentVersion: string }

export const AgentRecommendationsSection: React.FC<Props> = ({ valuation: v, consentVersion }) => {
  const { t, i18n } = useTranslation('valuation');
  const { state, dispatch } = useAppContext();
  const signedIn = !!state?.isAuthenticated;
  const track = useValuationAnalytics();
  const recs = useAgentRecommendations(v.id, i18n.language, true);
  const notify = useValuationAlert(v.id);
  const [selected, setSelected] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [sentTo, setSentTo] = useState<string[] | null>(null);

  const agents = recs.data?.recommendations ?? [];
  const shown = recs.data ? agents.length : -1;
  useEffect(() => {
    if (shown >= 0) track('agent_recommendations_viewed', { countryCode: v.countryCode, count: shown });
  }, [shown, track, v.countryCode]);
  const canConsult = !!recs.data?.consultationEnabled;
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < 3 ? [...s, id] : s));
  const chosen = agents.filter((a) => selected.includes(a.agentId));

  const startConsultation = () => {
    if (!signedIn) { dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } }); return; }
    track('consultation_started', { countryCode: v.countryCode });
    setOpen(true);
  };

  return (
    <section className={`${GLASS_CARD} space-y-4 p-5 sm:p-6 print:hidden`} aria-labelledby="v2-agents-title">
      <div>
        <h3 id="v2-agents-title" className="text-lg font-bold text-neutral-900">{t('v2.agents.title', 'Thinking about selling?')}</h3>
        <p className="mt-1 text-sm text-neutral-700">{t('v2.agents.subtitle', 'Connect with a local real estate professional who understands your neighbourhood and discover what your property could sell for.')}</p>
      </div>
      {recs.isLoading && <div className="grid gap-3 sm:grid-cols-2"><div className={`h-36 ${SHIMMER}`} /><div className={`h-36 ${SHIMMER}`} /></div>}
      {recs.isError && <p role="alert" className="text-sm text-neutral-600">{t('v2.agents.error', 'We could not load local professionals right now.')}</p>}
      {sentTo && <SentConfirmation valuationId={v.id} names={sentTo} />}
      {!recs.isLoading && agents.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {agents.map((a) => (
            <AgentCard key={a.agentId} agent={a} selectable={canConsult && a.consultationAvailable && !sentTo} unavailable={canConsult && !a.consultationAvailable && !sentTo} selected={selected.includes(a.agentId)}
              onToggle={() => toggle(a.agentId)}
              onOpenProfile={() => { track('agent_profile_opened', { countryCode: v.countryCode }); navigate(paths.agent(a.agentId)); }} />
          ))}
        </ul>
      )}
      {!recs.isLoading && !recs.isError && agents.length === 0 && (
        <div className="space-y-2 text-sm text-neutral-700">
          <p>{t('v2.agents.none', 'We do not have a matching professional for this area yet.')}</p>
          {signedIn && (
            <button type="button" className={GLASS_BUTTON} disabled={notify.isPending || notify.isSuccess} onClick={() => notify.mutate('agent_available')}>
              {notify.isSuccess ? t('v2.agents.notifyOn', 'We will let you know') : t('v2.agents.notify', 'Notify me when one is available')}
            </button>
          )}
        </div>
      )}
      {!sentTo && (
        <div className="flex flex-col gap-2 sm:flex-row">
          {canConsult && agents.some((a) => a.consultationAvailable) && (
            <button type="button" className={PRIMARY_BUTTON} disabled={chosen.length === 0} onClick={startConsultation}>
              {t('v2.agents.cta', 'Request a free consultation')}{chosen.length > 0 ? ` (${chosen.length})` : ''}
            </button>
          )}
          <button type="button" className={GLASS_BUTTON} onClick={() => navigate(paths.agents(agentsNearQuery(valuedPlace(v))))}>{t('v2.agents.explore', 'Explore local agents')}</button>
        </div>
      )}
      {open && (
        <ConsultationDialog valuationId={v.id} recipients={chosen} consentVersion={consentVersion}
          defaults={{ fullName: state?.currentUser?.name ?? '', email: state?.currentUser?.email ?? '', language: i18n.language.slice(0, 2), timeframe: v.sellingIntent ?? '' }}
          onClose={() => setOpen(false)} onSent={() => { setOpen(false); setSentTo(chosen.map((a) => a.name)); }} />
      )}
    </section>
  );
};
