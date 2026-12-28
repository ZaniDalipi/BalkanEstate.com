import Notification from '../../models/Notification';
import Promotion from '../../models/Promotion';
import PromotionCoupon from '../../models/PromotionCoupon';
import Property from '../../models/Property';
import SavedSearch from '../../models/SavedSearch';
import Subscription from '../../models/Subscription';
import User from '../../models/User';
import { getNextMonthStart, type QuotaField } from '../../utils/monthlyQuota';
import { decryptField } from '../../utils/fieldEncryption';
import SecondFactor from '../../modules/identity/infrastructure/models/SecondFactor';
import { codeForStep, stepAt } from '../../modules/identity/domain/totp';
import { changeListings } from '../../modules/billing';
import { myPlan } from '../../modules/agencies/application/myMembership';
import Agency from '../../models/Agency';
import { ACCOUNTS, emailOf } from './accounts';
import { endPlans, passDays } from './passDays';
import { findPerson, pay } from './prepare';

/** What can be done to the running test site from a second terminal. */

type Say = (text: string) => void;

const wholeNumber = (text: string | undefined, max: number, what: string): number => {
  const value = Number(text);
  if (!text || !Number.isInteger(value) || value < 0 || value > max) throw new Error(`${what} must be a whole number from 0 to ${max}`);
  return value;
};

const day = (date: Date | null | undefined): string => (date ? new Date(date).toISOString().slice(0, 10) : '-');

/** Does something, then shows every message that people got because of it. */
const withMessages = async (say: Say, work: () => Promise<unknown>): Promise<void> => {
  const before = await Notification.distinct('_id');
  await work();
  const messages = await Notification.find({ _id: { $nin: before } }).sort({ createdAt: 1 }).lean();
  const people = new Map((await User.find({ _id: { $in: messages.map(({ userId }) => userId) } }).select('email')).map(({ _id, email }) => [String(_id), email]));
  say(messages.length ? '\nMessages people got:' : '\nNobody got a message.');
  for (const { userId, title, message } of messages) say(`  ${people.get(String(userId))}: ${title} | ${message}`);
};

const days = async (say: Say, [count]: string[]) => withMessages(say, async () => {
  const passed = await passDays(wholeNumber(count, 800, 'The number of days'));
  say(`${passed.days} days passed. Plans ended: ${passed.plansEnded}, agency plans ended: ${passed.agenciesEnded}, listings hidden: ${passed.hidden}, reminders: ${passed.reminded}`);
});

const payFor = async (say: Say, [account, plan]: string[]) => withMessages(say, async () => {
  const { subscription } = await pay(await findPerson(account ?? ''), plan ?? '');
  say(`${account} paid for ${plan}. It runs until ${day(subscription?.expirationDate)}`);
});

/** Ends the plans of these accounts today, as if they were not renewed; everybody else's time stays as it is. */
const end = async (say: Say, accounts: string[]) => withMessages(say, async () => {
  if (accounts.length === 0) throw new Error('Whose plan should end? For example: end adria-monthly');
  await endPlans(await Promise.all(accounts.map(findPerson)));
  say(`Ended today: ${accounts.join(', ')}`);
});

const posted = async (say: Say, [account, count, side]: string[]) => {
  const person = await findPerson(account ?? '');
  const used = wholeNumber(count, 100_000, 'The number of listings');
  const agency = side === 'agency' ? await Agency.findOne({ ownerId: person._id }) : null;
  if (side === 'agency' && !agency) throw new Error(`${account} does not own an agency`);
  const amount = await changeListings(agency ? { agency } : { user: person }, { used });
  say(`${agency?.name ?? account}: ${amount.used} of ${amount.limit} used, until ${day(amount.until)}`);
};

const show = async (say: Say, [account]: string[]) => {
  const person = await findPerson(account ?? '');
  const { listings: { own, agency }, membership, hiding } = await myPlan(person);
  const plans = await Subscription.find({ userId: person._id }).sort({ expirationDate: 1 }).lean();
  say(`${person.name} (${person.email})`);
  say(`  private listings: ${own.used} of ${own.limit} ${own.per === 'online' ? 'online' : `this ${own.per}, new ones on ${day(own.renewsAt)}`}`);
  if (agency) say(`  agency's listings: ${agency.used} of ${agency.limit}${agency.runs ? '' : ' (its plan has ended)'}`);
  say(`  agency: ${membership ? `${membership.name}, ${membership.standing}${membership.leaveBy ? `, must leave on ${day(membership.leaveBy)}` : ''}` : 'none'}`);
  if (hiding) say(`  hidden on ${day(hiding.hideOn)}: ${hiding.toHide} of ${hiding.online}`);
  for (const plan of plans) say(`  plan ${plan.productId}: ${plan.status}, until ${day(plan.expirationDate)}`);
};

/** The code from the authenticator app that the admin does not have. */
const code = async (say: Say) => {
  const factor = await SecondFactor.findOne({ userId: (await findPerson('admin'))._id });
  if (!factor) throw new Error('The admin has no second step');
  say(`Code for the admin's second step: ${codeForStep(decryptField(factor.secret), stepAt(Date.now()))} (works about a minute, once)`);
};

/** The codes somebody can hand out or use, so nobody has to look for them in an email. */
const codes = async (say: Say, [account]: string[]) => {
  const person = await findPerson(account ?? '');
  const agency = await Agency.findOne({ $or: [{ ownerId: person._id }, { agents: person._id }] });
  if (agency) {
    say(`${agency.name}: invitation code ${agency.invitationCode}`);
    for (const { code, status } of agency.agentCoupons) say(`  agent code ${code}: ${status}`);
  }
  const coupons = await PromotionCoupon.find({ generatedForUserId: { $in: [person._id, agency?.ownerId] } }).sort({ createdAt: 1 }).lean();
  for (const { code, applicableTiers, applicableDurations, currentTotalUses, validUntil } of coupons) {
    say(`  promotion coupon ${code}: ${applicableTiers?.join(', ')}, ${applicableDurations?.join('/') || '7/15/30'} days, until ${day(validUntil)}${currentTotalUses > 0 ? ', used' : ''}`);
  }
  if (!agency && coupons.length === 0) say('No codes');
};

const COUNTERS: Record<string, QuotaField> = { insights: 'neighborhoodInsights', chat: 'aiMessagesUsage', photos: 'imageDescriptionUsage', styles: 'roomStyleUsage' };

/** So that nobody has to save 49 searches or ask 29 times by hand. */
const used = async (say: Say, [account, what = '', count]: string[]) => {
  const person = await findPerson(account ?? '');
  const number = wholeNumber(count, 1000, 'The number');
  if (what === 'searches') {
    await SavedSearch.deleteMany({ userId: person._id });
    await SavedSearch.insertMany(Array.from({ length: number }, (_, n) => ({ userId: person._id, name: `Test search ${n + 1}`, filters: { maxPrice: 100_000 + n } })));
  } else if (COUNTERS[what]) {
    await User.updateOne({ _id: person._id }, { $set: { [COUNTERS[what]]: { monthlyCount: number, monthResetDate: getNextMonthStart() } } });
  } else throw new Error(`What was used? One of: searches, ${Object.keys(COUNTERS).join(', ')}`);
  say(`${account}: ${number} ${what}`);
};

/** A promotion as they were sold before, on the newest listing of this account. */
const promoted = async (say: Say, [account, count]: string[]) => {
  const person = await findPerson(account ?? '');
  const days = wholeNumber(count, 90, 'The number of days');
  const listing = await Property.findOne({ sellerId: person._id, status: 'active' }).sort({ createdAt: -1 });
  if (!listing) throw new Error(`${account} has no listing online`);
  const [startDate, endDate] = [new Date(), new Date(Date.now() + days * 86_400_000)];
  await Promotion.create({ userId: person._id, propertyId: listing._id, promotionTier: 'featured', duration: [7, 15, 30, 60, 90].find((one) => one >= days), startDate, endDate, isActive: true, price: 0 });
  await Property.updateOne({ _id: listing._id }, { $set: { isPromoted: true, promotionTier: 'featured', promotionStartDate: startDate, promotionEndDate: endDate } });
  say(`"${listing.title}" is promoted until ${day(endDate)}`);
};

const accounts = async (say: Say) => { for (const { account, name, plan, agency } of ACCOUNTS) say(`  ${emailOf(account).padEnd(26)} ${name.padEnd(16)} ${plan ?? ''} ${agency ? `${agency.name} (${agency.by})` : ''}`); };

export const COMMANDS: Record<string, { does: string; run: (say: Say, args: string[]) => Promise<void> }> = {
  accounts: { does: 'accounts                       who there is', run: accounts },
  show: { does: 'show <account>                 listings used, agency and plans of one account', run: show },
  days: { does: 'days <number>                  lets days pass, one by one, with the daily jobs', run: days },
  end: { does: 'end <account> [<account> …]    ends the running plan of these accounts today', run: end },
  pay: { does: 'pay <account> <plan>           a payment: pro_monthly, pro_yearly, agency_yearly, buyer_pro_monthly', run: payFor },
  posted: { does: 'posted <account> <n> [agency]  sets how many were posted this month or year; with "agency", for the agency they own', run: posted },
  used: { does: 'used <account> <what> <n>      sets how much was used: searches, insights, chat, photos, styles', run: used },
  promoted: { does: 'promoted <account> <days>      a promotion that runs so many days, on their newest listing', run: promoted },
  codes: { does: 'codes <account>                invitation, agent and promotion codes of somebody or their agency', run: codes },
  code: { does: "code                           the code for the admin's second step", run: code },
};
