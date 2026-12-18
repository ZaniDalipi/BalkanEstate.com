import React from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { referralKeys } from '@/src/shared/query/queryKeys';
import { updateParticipant } from '../../../data/referralApi';
import { useAdminSection } from './useAdminSection';
import type { ParticipantRow } from './adminTypes';
import { SHIMMER } from '../styles';
import { useAdminLabels } from './useAdminLabels';

export const ParticipantsTab: React.FC = () => {
  const { t } = useTranslation('valuation');
  const qc = useQueryClient();
  const l = useAdminLabels();
  const q = useAdminSection<ParticipantRow[]>('participants');
  const set = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => updateParticipant(id, status),
    onSuccess: () => void qc.invalidateQueries({ queryKey: referralKeys.admin('participants') }),
  });
  if (q.isLoading) return <div className={`h-48 ${SHIMMER}`} />;
  if (!q.data) return <p role="alert" className="text-sm text-red-700">{t('v2.admin.loadError', 'Could not load this section.')}</p>;
  if (q.data.length === 0) return <p className="text-sm text-neutral-600">{t('v2.admin.noParticipants', 'No agent has joined the programme yet.')}</p>;
  return (
    <ul className="space-y-2">
      {q.data.map((p) => (
        <li key={p._id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3 ring-1 ring-slate-900/5">
          <div className="text-sm">
            <p className="font-semibold">{p.userId?.name ?? '—'} {p.agentId?.agencyName ? `· ${p.agentId.agencyName}` : ''}</p>
            <p className="text-xs text-neutral-500">{l.participant(p.status)} · {p.agreementVersion} · {t('v2.admin.capacity', 'capacity {{n}}', { n: p.capacity })}{p.agentId?.licenseVerified ? '' : ` · ${t('v2.admin.licenceUnverified', 'licence unverified')}`}</p>
          </div>
          <div className="flex gap-2">
            {p.status !== 'approved' && <button type="button" disabled={set.isPending} onClick={() => set.mutate({ id: p._id, status: 'approved' })} className="min-h-[44px] rounded-xl bg-primary px-3 text-sm font-semibold text-white">{t('v2.admin.approve', 'Approve')}</button>}
            {p.status !== 'suspended' && <button type="button" disabled={set.isPending} onClick={() => set.mutate({ id: p._id, status: 'suspended' })} className="min-h-[44px] rounded-xl px-3 text-sm font-semibold ring-1 ring-slate-900/10">{t('v2.admin.suspend', 'Suspend')}</button>}
          </div>
        </li>
      ))}
      {set.isError && <li role="alert" className="text-sm text-red-700">{t('v2.admin.saveError', 'Could not save. Please try again.')}</li>}
    </ul>
  );
};
