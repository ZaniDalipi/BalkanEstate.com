import type { Message } from './messages';

export const REMIND_DAYS_BEFORE = 3;

export interface EndingPlan {
  endsAt: Date;
  /** Private listings a month in an agency, or the plan's listings on their own. */
  listings: number;
  per: 'month' | 'year';
  freeListings: number;
  /** Their listings online now that count for the free number. */
  online: number;
  agency: { name: string; seatIsFree: boolean; share: number } | null;
}

const day = (date: Date): string => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const inAgency = ({ name, seatIsFree, share }: NonNullable<EndingPlan['agency']>): string[] => [
  `${name} loses the ${share} listings your plan adds to its total.`,
  seatIsFree
    ? `You can stay in ${name}, because it has a free seat for you now.`
    : `All seats in ${name} are taken now. Without Pro you have 7 days to get a plan again, then your membership ends.`,
];

const online = ({ online: count, freeListings }: EndingPlan): string[] =>
  (count > freeListings ? [`You have ${count} of these online. 30 days after your plan ends only ${freeListings} stay, the others are hidden until you have a plan again.`] : []);

/** What somebody loses when their Pro ends, a few days before it does. */
export const endingReminder = (plan: EndingPlan): Message => ({
  type: 'plan_ending', title: `Your Pro ends on ${day(plan.endsAt)}`, icon: 'clock', action: { label: 'Renew Pro', url: '/subscribe' },
  message: [
    `Renew before ${day(plan.endsAt)} to keep everything as it is. Without Pro:`,
    `${plan.agency ? 'Private listings' : 'Listings'}: ${plan.listings} a ${plan.per} now, then ${plan.freeListings} online.`,
    ...(plan.agency ? inAgency(plan.agency) : []),
    ...online(plan),
    'AI chat, area insights, saved searches and room styles go back to the free limits.',
  ].join('\n'),
  data: { endsAt: plan.endsAt, listings: plan.listings, per: plan.per, freeListings: plan.freeListings, agencyName: plan.agency?.name },
});
