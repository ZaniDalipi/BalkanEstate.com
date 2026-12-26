/**
 * One readable address per agency: "{country}/{name}", with a number after it
 * when another agency has the same name.
 */
import request from 'supertest';
import Agency, { type IAgency } from '../models/Agency';
import agencyRoutes from '../routes/agencyRoutes';
import { agencySlugBase, isWholeAgencySlug } from '../utils/agencySlug';
import { appWith, makeAgency, signInAs } from './security/helpers';

const app = appWith('/api/agencies', agencyRoutes);

/** Saved the way the site does it: without saying what its address is. */
const create = async (name: string, country = 'North Macedonia') =>
  await makeAgency(await signInAs(), { name, country, slug: undefined }) as unknown as IAgency;

describe('agencySlugBase', () => {
  it('writes the country and the name in latin letters', () => {
    expect(agencySlugBase({ name: 'Balkan Estate AI', country: 'North Macedonia' })).toBe('north-macedonia/balkan-estate-ai');
    expect(agencySlugBase({ name: 'Shtëpia Ime', country: 'Albania' })).toBe('albania/shtepia-ime');
    expect(agencySlugBase({ name: 'Агенција Дом', country: 'North Macedonia' })).toBe('north-macedonia/agencija-dom');
    expect(agencySlugBase({ name: 'Σπίτι', country: 'Greece' })).toBe('greece/spiti');
  });

  it('always has a name in it', () => {
    expect(agencySlugBase({ name: '★★★', country: 'Serbia' })).toBe('serbia/agency');
    expect(agencySlugBase({ name: 'Dom' })).toBe('dom');
  });
});

it('knows an address with a part missing', () => {
  expect(isWholeAgencySlug('serbia/dom')).toBe(true);
  expect(isWholeAgencySlug('serbia,dom')).toBe(true);
  expect(isWholeAgencySlug('serbia/')).toBe(false);
  expect(isWholeAgencySlug('')).toBe(false);
  expect(isWholeAgencySlug(undefined)).toBe(false);
});

describe('saving an agency', () => {
  it('numbers agencies with the same name in one country', async () => {
    expect((await create('Dom')).slug).toBe('north-macedonia/dom');
    expect((await create('DOM')).slug).toBe('north-macedonia/dom-2');
    expect((await create('Дом')).slug).toBe('north-macedonia/dom-3');
    expect((await create('Dom', 'Serbia')).slug).toBe('serbia/dom');
  });

  it('keeps the address when the name changes', async () => {
    const agency = await create('First name');
    agency.name = 'Second name';
    await agency.save();
    expect(agency.slug).toBe('north-macedonia/first-name');
  });
});

describe('opening an agency by its id', () => {
  it('answers with its address', async () => {
    const agency = await create('Open me');
    const res = await request(app).get(`/api/agencies/${agency._id}`);
    expect(res.status).toBe(200);
    expect(res.body.agency.slug).toBe('north-macedonia/open-me');
  });

  it('gives one saved without a whole address a new one that opens it', async () => {
    const agency = await create('Стан');
    await Agency.collection.updateOne({ _id: agency._id as never }, { $set: { slug: 'north-macedonia/' } });
    const res = await request(app).get(`/api/agencies/${agency._id}`);
    expect(res.body.agency.slug).toBe('north-macedonia/stan');
    const named = await request(app).get('/api/agencies/north-macedonia/stan');
    expect(named.status).toBe(200);
    expect(named.body.agency.name).toBe('Стан');
  });
});
