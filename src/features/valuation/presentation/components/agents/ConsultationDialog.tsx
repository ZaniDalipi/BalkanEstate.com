import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { useEscapeLayer } from '@/src/features/developments/components/public/explorer/useEscapeLayer';
import type { AgentRecommendation } from '../../../domain/valuationV2Types';
import { emptyConsultation, toConsultationBody, validateConsultation, type ConsultationDraft } from '../../../domain/consultationForm';
import { useRequestConsultation } from '../../hooks/useValuationV2';
import { useValuationAnalytics } from '../../hooks/useValuationAnalytics';
import { GLASS_BUTTON, GLASS_SHELL, PRIMARY_BUTTON } from '../styles';
import { ConsentFields } from './ConsentFields';
import { ContactFields } from './ContactFields';
import { consultationErrorKey } from './consultationErrors';
import { useAskBeforeClosing } from '@/src/shared/hooks/useAskBeforeClosing';
import { useChangedSinceOpen } from '@/src/shared/hooks/useChangedSinceOpen';

interface Props {
  valuationId: string;
  recipients: AgentRecommendation[];
  consentVersion: string;
  defaults: { fullName: string; email: string; language: string; timeframe: string };
  onClose: () => void;
  onSent: () => void;
}

export const ConsultationDialog: React.FC<Props> = ({ valuationId, recipients, consentVersion, defaults, onClose, onSent }) => {
  const { t } = useTranslation('valuation');
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const track = useValuationAnalytics();
  const [key] = useState(() => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`));
  const [draft, setDraft] = useState<ConsultationDraft>(() => ({
    ...emptyConsultation(defaults.language, defaults.timeframe), fullName: defaults.fullName, email: defaults.email, agentIds: recipients.map((r) => r.agentId),
  }));
  const [problem, setProblem] = useState<{ field?: string; text: string } | null>(null);
  const send = useRequestConsultation(valuationId);
  const { changed } = useChangedSinceOpen(draft);
  const { requestClose, question } = useAskBeforeClosing(changed && !send.isPending, onClose);
  useEscapeLayer(ref, requestClose);
  const update = (p: Partial<ConsultationDraft>) => { setDraft((d) => ({ ...d, ...p })); setProblem(null); };
  const err = (f: keyof ConsultationDraft) => (problem?.field === f ? problem.text : null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const invalid = validateConsultation(draft);
    if (invalid) { setProblem({ field: invalid.field, text: t(invalid.key, invalid.fallback) }); return; }
    send.mutate({ body: toConsultationBody(draft, consentVersion), key }, {
      onSuccess: () => { track('consultation_requested', { agentCount: draft.agentIds.length }); onSent(); },
      onError: (error) => { const m = consultationErrorKey(error); setProblem({ field: m.field, text: t(m.key, m.fallback) }); },
    });
  };

  // Portalled: a transformed ancestor (page animations) would otherwise trap `fixed` inside the result card.
  return createPortal(
    <div className="fixed inset-0 z-[5000] flex items-end justify-center bg-slate-900/30 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <motion.div ref={ref} role="dialog" aria-modal="true" aria-labelledby="v2-lead-title"
        initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : 0.25 }}
        className={`${GLASS_SHELL} dialog-fit max-h-[92vh] w-full max-w-2xl overflow-y-auto bg-white/90 p-5 sm:p-7`}>
        <h2 id="v2-lead-title" className="text-xl font-bold text-neutral-900">{t('v2.lead.title', 'Request a free consultation')}</h2>
        <div className="mt-3 rounded-2xl bg-sky-50/80 p-3 ring-1 ring-sky-100">
          <p className="text-sm font-semibold text-sky-900">{t('v2.lead.recipients', 'Your request goes only to:')}</p>
          <ul className="mt-1 text-sm text-sky-900/90">
            {recipients.map((r) => <li key={r.agentId}>{r.name}{r.agencyName ? ` — ${r.agencyName}` : ''}</li>)}
          </ul>
          <p className="mt-1 text-xs text-sky-900/70">{t('v2.lead.noAuto', 'Nothing is sent until you press Send. They see your contact details only after accepting.')}</p>
        </div>
        <form className="mt-5 space-y-5" onSubmit={submit} noValidate>
          <ContactFields draft={draft} update={update} err={err} />
          <ConsentFields draft={draft} update={update} errorField={problem?.field} errorText={problem?.text} />
          {problem && !problem.field && <p role="alert" className="rounded-2xl bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">{problem.text}</p>}
          {problem?.field === 'agentIds' && <p role="alert" className="text-sm text-red-700">{problem.text}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className={GLASS_BUTTON} onClick={requestClose}>{t('v2.common.cancel', 'Cancel')}</button>
            <button type="submit" className={PRIMARY_BUTTON} disabled={send.isPending} aria-busy={send.isPending}>
              {send.isPending ? t('v2.lead.sending', 'Sending…') : t('v2.lead.send', 'Send request')}
            </button>
          </div>
        </form>
      </motion.div>
      {question}
    </div>,
    document.body,
  );
};
