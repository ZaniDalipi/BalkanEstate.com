import type { NotificationType } from '../../../models/Notification';

/** What agents and owners are told when a plan, a seat or a membership changes. */
export interface Message {
  type: NotificationType;
  title: string;
  message: string;
  icon: string;
  action: { label: string; url: string };
  priority?: 'normal' | 'high';
  noEmail?: boolean;
  data?: Record<string, unknown>;
}

interface AgencyName { _id: unknown; name: string; slug?: string }

const GET_PRO = { label: 'Get Pro', url: '/subscribe' };
const MY_PLAN = { label: 'See my plan', url: '/account/subscription' };
const TEAM = { label: 'Open my agents', url: '/agency-dashboard/agents' };
const day = (date: Date): string => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const toAgent = (agency: AgencyName, message: Omit<Message, 'type' | 'data'>): Message => ({ type: 'agency_membership', data: { agencyName: agency.name }, ...message });
const toOwner = (agency: AgencyName, message: Omit<Message, 'type' | 'data' | 'action'>): Message =>
  ({ type: 'agency_member_plan', data: { agencyName: agency.name }, action: TEAM, ...message });

export const messages = {
  seatTaken: (agency: AgencyName, listings: { free: number; pro: number }) => toAgent(agency, {
    title: 'Your Pro has ended, you stay in your agency', icon: 'user', action: GET_PRO,
    message: `You keep your place in ${agency.name} and can keep posting for it. As a private seller you can now have ${listings.free} listings online. Get Pro again to have ${listings.pro} private listings a month.`,
  }),
  ownerSeatTaken: (agency: AgencyName, agent: string) => toOwner(agency, {
    title: `${agent} now uses one of your seats`, icon: 'user', priority: 'normal',
    message: `The Pro plan of ${agent} has ended. They stay in ${agency.name} on one of your seats and can keep posting for the agency.`,
  }),
  codesStopped: (agency: AgencyName, count: number) => toOwner(agency, {
    title: count === 1 ? 'One unused agent code stopped working' : `${count} unused agent codes stopped working`, icon: 'ticket', priority: 'normal', noEmail: true,
    message: 'An agent whose Pro ended took a seat, so there is no place for this code any more. It works for a new agent again when you make new codes after a seat is free.',
  }),
  noSeat: (agency: AgencyName, leaveBy: Date) => toAgent(agency, {
    title: 'Get Pro to stay in your agency', icon: 'clock', action: GET_PRO,
    message: `Your Pro has ended and all seats in ${agency.name} are taken. Get Pro or enter an agent code by ${day(leaveBy)}, otherwise your membership ends. Until then you can keep posting for the agency.`,
  }),
  ownerNoSeat: (agency: AgencyName, agent: string, leaveBy: Date) => toOwner(agency, {
    title: `${agent} has no seat`, icon: 'clock',
    message: `The Pro plan of ${agent} has ended and all your seats are taken. They leave ${agency.name} on ${day(leaveBy)} if they don't get Pro and no seat becomes free.`,
  }),
  removedWithoutPlan: (agency: AgencyName) => toAgent(agency, {
    title: `You are no longer in ${agency.name}`, icon: 'user-minus', action: GET_PRO,
    message: `Your Pro ended and no seat became free. Your account and your listings are still here. To come back, get Pro and ask to join again, or enter an agent code from the agency.`,
  }),
  ownerRemovedWithoutPlan: (agency: AgencyName, agent: string) => toOwner(agency, {
    title: `${agent} has left your agency`, icon: 'user-minus',
    message: `${agent} had no Pro and no seat for 7 days, so their membership of ${agency.name} has ended. They can join again with Pro or with an agent code.`,
  }),
  gotCode: (agency: AgencyName, privateListings: number) => toAgent(agency, {
    title: `${agency.name} gave you an agent plan`, icon: 'ticket', action: MY_PLAN,
    message: `You can now post ${privateListings} listings a month as a private seller and use the paid tools, as long as you are in the agency.`,
  }),
  agencyPlanEnded: (agency: AgencyName, hadCode: boolean) => toAgent(agency, {
    title: `The plan of ${agency.name} has ended`, icon: 'alert-circle', action: hadCode ? GET_PRO : MY_PLAN,
    message: hadCode
      ? 'Your agent plan came from it and has ended too. You are still in the agency; when it renews, your plan continues. Until then nobody can post for the agency.'
      : 'You are still in the agency and keep your own plan. Until it renews, nobody can post for the agency.',
  }),
  ownerPlanEnded: (agency: AgencyName) => toOwner(agency, {
    title: 'Your agency plan has ended', icon: 'alert-circle',
    message: `Nobody can post for ${agency.name} until you renew. Your agents stay in the agency, and those with a code get their plan back when you renew.`,
  }),
  agencyPlanBack: (agency: AgencyName) => toAgent(agency, {
    title: `${agency.name} is active again`, icon: 'check-circle', action: MY_PLAN, priority: 'normal',
    message: 'You can post for the agency again. An agent plan from the agency continues as well.',
  }),
  agencyDeleted: (agency: AgencyName, planUntil: Date | null) => toAgent(agency, {
    title: `${agency.name} has been closed`, icon: 'building', action: planUntil ? GET_PRO : MY_PLAN,
    message: planUntil
      ? `Your agent plan from the agency runs until ${day(planUntil)}. Get Pro before that to keep your listings and tools.`
      : 'Your own plan and your listings stay as they are.',
  }),
};
