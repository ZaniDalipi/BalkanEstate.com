import type { Development, NearbyPlace, PaymentPlan, ResidenceSpec, UpdateDevelopmentPayload } from '../../../../domain/types';
import type { MilestoneRow, NearbyRow, PaymentStepRow, SpecRow } from '../../../../domain/validation/residenceProfileValidation';

/**
 * Saved residence-profile values ⇄ the rows the editors hold (numbers as typed
 * text, dates as "YYYY-MM"). Pure, so a round trip can be tested without
 * rendering: a residence's rows turned back into a payload equal what it has.
 */

export const specRows = (d: Pick<Development, 'specifications'>): SpecRow[] => (d.specifications ?? []).map((s) => ({ category: s.category, text: s.text }));

export const specPayload = (rows: SpecRow[]): Pick<UpdateDevelopmentPayload, 'specifications'> => ({
  specifications: rows.map((r) => ({ category: r.category, text: r.text.trim() }) as ResidenceSpec),
});

/** "2026-03-01T00:00:00.000Z" → "2026-03" (read in UTC, as stored). */
export const toMonth = (iso: string): string => (/^\d{4}-\d{2}/.exec(iso)?.[0] ?? '');

export const milestoneRows = (d: Pick<Development, 'milestones'>): MilestoneRow[] =>
  (d.milestones ?? []).map((m) => ({ title: m.title, date: toMonth(m.date), done: !!m.done, note: m.note ?? '', photoUrl: m.photoUrl ?? '' }));

export const milestonePayload = (rows: MilestoneRow[]): Pick<UpdateDevelopmentPayload, 'milestones'> => ({
  milestones: rows.map((r) => ({
    title: r.title.trim(),
    date: r.date,
    done: r.done,
    ...(r.note.trim() ? { note: r.note.trim() } : {}),
    ...(r.photoUrl ? { photoUrl: r.photoUrl } : {}),
  })),
});

export const paymentRows = (d: Pick<Development, 'paymentPlan'>): { steps: PaymentStepRow[]; note: string } => ({
  steps: (d.paymentPlan?.steps ?? []).map((s) => ({ label: s.label, percent: String(s.percent) })),
  note: d.paymentPlan?.note ?? '',
});

export const paymentPayload = (steps: PaymentStepRow[], note: string): Pick<UpdateDevelopmentPayload, 'paymentPlan'> => {
  const plan: PaymentPlan = { steps: steps.map((s) => ({ label: s.label.trim(), percent: Number(s.percent) })) };
  if (note.trim()) plan.note = note.trim();
  return { paymentPlan: plan };
};

export const nearbyRows = (d: Pick<Development, 'nearby'>): NearbyRow[] =>
  (d.nearby ?? []).map((n) => ({ kind: n.kind, name: n.name ?? '', minutes: String(n.minutes), mode: n.mode }));

export const nearbyPayload = (rows: NearbyRow[]): Pick<UpdateDevelopmentPayload, 'nearby'> => ({
  nearby: rows.map((r) => ({ kind: r.kind, ...(r.name.trim() ? { name: r.name.trim() } : {}), minutes: Number(r.minutes), mode: r.mode }) as NearbyPlace),
});

/** A suggested or saved place as an editable row. */
export const placeToRow = (p: NearbyPlace): NearbyRow => ({ kind: p.kind, name: p.name ?? '', minutes: String(p.minutes), mode: p.mode });
