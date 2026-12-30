import { useTranslation } from 'react-i18next';
import type { Membership, MyPlan } from '../../domain/plan';
import { usePlanDate } from './usePlanDate';

type Kind = 'paused' | 'pausedOwner' | Membership['standing'];

const kindOf = ({ runs, standing }: Membership): Kind => {
  if (runs) return standing;
  return standing === 'owner' ? 'pausedOwner' : 'paused';
};

const TEXTS: Record<Kind, { title: string; text: string }> = {
  paused: { title: 'The plan of {{agency}} has ended', text: 'You are still in the agency, but nobody can post for it until it is renewed.' },
  pausedOwner: { title: 'The plan of {{agency}} has ended', text: 'Nobody can post for the agency until you renew. Your agents stay, and those with a code get their plan back when you do.' },
  waiting: { title: 'Get Pro to stay in {{agency}}', text: 'Your Pro has ended and all seats of the agency are taken. Without a plan your membership ends on {{date}}. Until then you can keep posting for the agency.' },
  seat: { title: 'You are in {{agency}} on one of its seats', text: 'You post from the listings of the agency. As a private seller you can have {{limit}} listings online.' },
  code: { title: 'Your agent plan comes from {{agency}}', text: 'It runs as long as you are in the agency and its plan runs.' },
  pro: { title: 'You are in {{agency}} with your own Pro', text: 'Your plan is yours: it does not change when you leave the agency.' },
  owner: { title: 'You run {{agency}}', text: 'Your agents and you share the listings of the agency.' },
};

/** In words: why somebody is in their agency, and what that gives them. */
export const useMembershipText = (membership: Membership, plan: MyPlan) => {
  const { t } = useTranslation(['myPlan']);
  const planDate = usePlanDate();
  const kind = kindOf(membership);
  const values = { agency: membership.name, date: planDate(membership.leaveBy), limit: plan.listings.own.limit };
  return {
    kind,
    title: t(`myPlan:membership.${kind}.title`, { defaultValue: TEXTS[kind].title, ...values }),
    text: t(`myPlan:membership.${kind}.text`, { defaultValue: TEXTS[kind].text, ...values }),
  };
};
