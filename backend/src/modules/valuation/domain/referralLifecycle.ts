/**
 * Referral lifecycle: a controlled state machine. A seller request holds one
 * referral per selected professional; each moves through these states only
 * along the listed edges, and only by an actor allowed to move it.
 */

export const REFERRAL_STATUSES = [
  'CREATED', 'PENDING_VERIFICATION', 'MATCHED', 'SENT_TO_AGENT', 'ACCEPTED', 'DECLINED', 'EXPIRED',
  'CONTACTED', 'CONSULTATION_SCHEDULED', 'CONSULTATION_COMPLETED', 'LISTING_AGREEMENT_SIGNED',
  'PROPERTY_LISTED', 'UNDER_OFFER', 'SOLD_REPORTED', 'SALE_VERIFIED', 'COMMISSION_CONFIRMED',
  'INVOICE_CREATED', 'PAID', 'LOST', 'CANCELLED', 'DISPUTED', 'REFUNDED',
] as const;
export type ReferralStatus = (typeof REFERRAL_STATUSES)[number];

export type ActorRole = 'seller' | 'agent' | 'agency_admin' | 'admin' | 'system';

const PIPELINE: ReferralStatus[] = ['CONTACTED', 'CONSULTATION_SCHEDULED', 'CONSULTATION_COMPLETED', 'LISTING_AGREEMENT_SIGNED', 'PROPERTY_LISTED', 'UNDER_OFFER', 'SOLD_REPORTED'];

/** Edges: from → to → who may take it. */
const EDGES: Partial<Record<ReferralStatus, Partial<Record<ReferralStatus, ActorRole[]>>>> = {
  CREATED: { PENDING_VERIFICATION: ['system'], MATCHED: ['system'], CANCELLED: ['seller', 'system', 'admin'] },
  PENDING_VERIFICATION: { MATCHED: ['system'], CANCELLED: ['seller', 'system', 'admin'], EXPIRED: ['system'] },
  MATCHED: { SENT_TO_AGENT: ['system'], CANCELLED: ['seller', 'system', 'admin'] },
  SENT_TO_AGENT: { ACCEPTED: ['agent', 'agency_admin'], DECLINED: ['agent', 'agency_admin'], EXPIRED: ['system'], CANCELLED: ['seller', 'admin'] },
  ACCEPTED: { CONTACTED: ['agent', 'agency_admin'], LOST: ['agent', 'agency_admin'], CANCELLED: ['seller', 'admin'], DISPUTED: ['agent', 'agency_admin', 'admin'] },
  SOLD_REPORTED: { SALE_VERIFIED: ['admin'], DISPUTED: ['agent', 'agency_admin', 'admin'], LOST: ['admin'] },
  SALE_VERIFIED: { COMMISSION_CONFIRMED: ['admin'], DISPUTED: ['agent', 'agency_admin', 'admin'] },
  COMMISSION_CONFIRMED: { INVOICE_CREATED: ['admin', 'system'], DISPUTED: ['agent', 'agency_admin', 'admin'] },
  INVOICE_CREATED: { PAID: ['system', 'admin'], DISPUTED: ['agent', 'agency_admin', 'admin'] },
  PAID: { REFUNDED: ['admin'], DISPUTED: ['agent', 'agency_admin', 'admin'] },
  DISPUTED: { SALE_VERIFIED: ['admin'], LOST: ['admin'], CANCELLED: ['admin'], REFUNDED: ['admin'], COMMISSION_CONFIRMED: ['admin'] },
};
// The agent-reported pipeline: forward (possibly skipping steps) until sale reported.
PIPELINE.forEach((from, i) => {
  const next: Partial<Record<ReferralStatus, ActorRole[]>> = { ...(EDGES[from] ?? {}) };
  for (const to of PIPELINE.slice(i + 1)) next[to] = ['agent', 'agency_admin'];
  next.LOST = ['agent', 'agency_admin', 'admin'];
  next.DISPUTED = ['agent', 'agency_admin', 'admin'];
  if (i < 3) next.CANCELLED = ['seller', 'admin'];
  EDGES[from] = next;
});

// From acceptance the agent may record any pipeline step it has reached.
for (const to of PIPELINE) EDGES.ACCEPTED = { ...EDGES.ACCEPTED, [to]: EDGES.ACCEPTED?.[to] ?? ['agent', 'agency_admin'] };

export const TERMINAL: ReadonlySet<ReferralStatus> = new Set(['DECLINED', 'EXPIRED', 'LOST', 'CANCELLED', 'REFUNDED']);

/** States in which the seller's contact details may be shown to the agent. */
export const CONTACT_VISIBLE: ReadonlySet<ReferralStatus> = new Set(
  REFERRAL_STATUSES.filter((s) => !['CREATED', 'PENDING_VERIFICATION', 'MATCHED', 'SENT_TO_AGENT', 'DECLINED', 'EXPIRED', 'CANCELLED'].includes(s)),
);

export interface StatusEvent {
  from: ReferralStatus;
  to: ReferralStatus;
  actorRole: ActorRole;
  actorId: string;
  at: string;
  idempotencyKey: string;
  note?: string;
}

export type TransitionResult =
  | { ok: true; changed: boolean; event?: StatusEvent }
  | { ok: false; error: 'INVALID_TRANSITION' | 'FORBIDDEN' | 'TERMINAL' };

export const allowedNext = (from: ReferralStatus, role: ActorRole): ReferralStatus[] =>
  Object.entries(EDGES[from] ?? {}).filter(([, roles]) => roles?.includes(role)).map(([to]) => to as ReferralStatus);

/**
 * Decide a transition. Idempotent: a repeat of an already applied
 * idempotency key succeeds without changing anything.
 */
export function transition(
  current: ReferralStatus,
  history: readonly StatusEvent[],
  to: ReferralStatus,
  actor: { role: ActorRole; id: string },
  idempotencyKey: string,
  at: Date,
  note?: string,
): TransitionResult {
  if (history.some((e) => e.idempotencyKey === idempotencyKey)) return { ok: true, changed: false };
  if (TERMINAL.has(current)) return { ok: false, error: 'TERMINAL' };
  const roles = EDGES[current]?.[to];
  if (!roles) return { ok: false, error: 'INVALID_TRANSITION' };
  if (!roles.includes(actor.role)) return { ok: false, error: 'FORBIDDEN' };
  return { ok: true, changed: true, event: { from: current, to, actorRole: actor.role, actorId: actor.id, at: at.toISOString(), idempotencyKey, note } };
}
