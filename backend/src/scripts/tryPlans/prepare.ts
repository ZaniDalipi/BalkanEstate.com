import fs from 'fs/promises';
import path from 'path';
import mongoose from 'mongoose';
import Agency, { type IAgency } from '../../models/Agency';
import Agent from '../../models/Agent';
import Product from '../../models/Product';
import Property from '../../models/Property';
import PromotionPlan from '../../models/PromotionPlan';
import User, { type IUser } from '../../models/User';
import SecondFactor from '../../modules/identity/infrastructure/models/SecondFactor';
import { joinAgency, openAgency } from '../../modules/agencies';
import { changeListings, reserveListing, type PostingRole } from '../../modules/billing';
import { uploadImage } from '../../services/mediaService';
import { processSubscriptionPayment, type ProcessPaymentResult } from '../../services/subscriptionPaymentService';
import { encryptField } from '../../utils/fieldEncryption';
import { createTotpSecret } from '../../modules/identity/domain/totp';
import { PRODUCTS } from '../seedProducts';
import { PROMOTION_PLANS } from '../seedPromotionPlans';
import { endPlans } from './passDays';
import { ACCOUNTS, AGENCIES, emailOf, PASSWORD, type Account } from './accounts';

/** Fills the empty test database: plans, accounts, agencies and a few listings, through the site's own code. */

const YEAR = 365 * 86_400_000;
type Person = mongoose.HydratedDocument<IUser>;

export const findPerson = async (account: string): Promise<Person> => {
  const person = await User.findOne({ email: emailOf(account) });
  if (!person) throw new Error(`No account "${account}". The accounts are: ${ACCOUNTS.map((one) => one.account).join(', ')}`);
  return person;
};

let payments = 0;
/** A payment as the payment page makes it, without a bank. */
export const pay = async (person: Person, productId: string): Promise<ProcessPaymentResult> => {
  const product = await Product.findOne({ productId });
  if (!product) throw new Error(`No plan "${productId}". For example: pro_monthly, pro_yearly, agency_yearly, buyer_pro_monthly`);
  payments += 1;
  return processSubscriptionPayment({
    userId: String(person._id), productId, store: 'web', amount: product.price, currency: product.currency, transactionId: `try-${Date.now()}-${payments}`, paidByUser: true,
  });
};

const makePerson = async ({ account, name, role }: Account, position: number): Promise<Person> => {
  const isAgent = role === 'agent';
  const person = await User.create({
    name, email: emailOf(account), password: PASSWORD, role, phone: `+3834410${String(1000 + position)}`, isEmailVerified: true, city: 'Budva', country: 'Montenegro',
    ...(isAgent ? { availableRoles: ['agent', 'private_seller'], activeRole: 'agent', primaryRole: 'agent', agencyName: 'Independent Agent', agentId: `AG-TRY-${1000 + position}` } : {}),
  });
  if (isAgent) await Agent.create({ userId: person._id, agencyName: 'Independent Agent', agentId: person.agentId, languages: ['English'], isActive: true });
  if (role === 'super_admin') await SecondFactor.create({ userId: person._id, secret: encryptField(createTotpSecret()), confirmedAt: new Date() });
  return person;
};

const makeAgency = async ({ name, city }: (typeof AGENCIES)[number], owner: Person): Promise<void> => {
  const agency = await Agency.create({
    name, city, country: 'Montenegro', email: owner.email, phone: owner.phone, address: 'Main Street 1', description: `${name} is a test agency.`, ownerId: owner._id, agents: [owner._id],
  });
  await openAgency(agency, owner, new Date(Date.now() + YEAR));
};

const agencyNamed = async (name: string): Promise<IAgency> => {
  const agency = await Agency.findOne({ name });
  if (!agency) throw new Error(`No agency ${name}`);
  return agency;
};

const join = async (person: Person, { name, by }: NonNullable<Account['agency']>): Promise<void> => {
  const agency = await agencyNamed(name);
  const code = by === 'code' ? agency.agentCoupons.find(({ status }) => status === 'available')?.code : undefined;
  await joinAgency(agency, String(person._id), by === 'code' ? 'code' : 'invitation', code);
};

const photo = async (person: Person): Promise<string> =>
  (await uploadImage(await fs.readFile(path.resolve(__dirname, '../../../../public/og-image.jpg')), { userId: String(person._id), type: 'property' })).url;

type Kind = 'online' | 'rented' | 'draft';

const store = async (person: Person, role: PostingRole, title: string, age: number, kind: Kind, _id = new mongoose.Types.ObjectId()): Promise<void> => {
  const imageUrl = await photo(person);
  const createdAt = new Date(Date.now() - age * 3_600_000);
  await Property.create({
    _id, sellerId: person._id, createdByName: person.name, createdByEmail: person.email, createdAsRole: role, status: kind === 'online' ? 'active' : kind, title, description: 'A bright flat with a balcony, close to the old town and the sea.',
    propertyType: 'apartment', ...(kind === 'rented' ? { listingType: 'rent', price: 450, rentPeriod: 'monthly' } : { listingType: 'sale', price: 120_000 + age * 5_000 }),
    address: `Main Street ${10 + age}`, city: 'Budva', country: 'Montenegro', lat: 42.286 + age / 1000, lng: 18.84 + age / 1000,
    beds: 2, baths: 1, livingRooms: 1, sqft: 60 + age, floorNumber: 2, totalFloors: 5, yearBuilt: 2015, imageUrl, images: [{ url: imageUrl, tag: 'exterior' }], createdAt,
  });
};

/** Online, so it takes a place like every listing that is posted. */
const postListing = async (person: Person, role: PostingRole, title: string, age: number): Promise<void> => {
  const _id = new mongoose.Types.ObjectId();
  const place = await reserveListing((await User.findById(person._id)) ?? person, role, _id);
  if (place.ok === false) throw new Error(`${person.email}: ${place.refusal.code}`);
  await store(person, role, title, age, 'online', _id);
  await place.keep();
};

const post = async (person: Person, { listings, rented, drafts = 0 }: Account): Promise<void> => {
  for (let n = 1; n <= (listings?.own ?? 0); n += 1) await postListing(person, 'private_seller', `${person.name}: private flat ${n}`, 10 - n);
  for (let n = 1; n <= (listings?.agency ?? 0); n += 1) await postListing(person, 'agent', `${person.name}: agency flat ${n}`, 20 - n);
  if (rented) await store(person, 'private_seller', `${person.name}: rented flat`, 30, 'rented');
  for (let n = 1; n <= drafts; n += 1) await store(person, 'agent', `${person.name}: draft ${n}`, 40 - n, 'draft');
};

export const prepare = async (): Promise<void> => {
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  // The server adds the others when it starts
  await Product.insertMany(PRODUCTS.filter(({ type }) => type === 'subscription'));
  await PromotionPlan.insertMany(PROMOTION_PLANS);
  for (const [position, account] of ACCOUNTS.entries()) {
    const person = await makePerson(account, position);
    if (account.plan) await pay(person, account.plan);
    const agency = account.agency?.by === 'owner' ? AGENCIES.find(({ name }) => name === account.agency?.name) : undefined;
    if (agency) await makeAgency(agency, person);
    else if (account.agency) await join(person, account.agency);
    await post(person, account);
    if (account.posted) await changeListings({ user: person }, { used: account.posted });
  }
  const ended = await Agency.find({ name: { $in: AGENCIES.filter(({ ends }) => ends).map(({ name }) => name) } }).select('ownerId').lean();
  await endPlans(ended.map(({ ownerId }) => ({ _id: ownerId })));
};
