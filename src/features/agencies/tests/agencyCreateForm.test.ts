import { describe, expect, it } from 'vitest';
import {
  answersForPayment, createStepError, DEFAULT_BUSINESS_HOURS, EMPTY_AGENCY_FORM, formFromStored,
  hasMeaningfulInput, toggleValue, withProfile,
} from '../domain/agencyCreateForm';

const form = (patch: Partial<typeof EMPTY_AGENCY_FORM>) => ({ ...EMPTY_AGENCY_FORM, ...patch });

describe('createStepError', () => {
  it('asks for the name on step 1', () => {
    expect(createStepError(1, form({ name: '  ' }))).toBe('nameRequired');
    expect(createStepError(1, form({ name: 'Acme' }))).toBeNull();
  });
  it('asks for both city and country on step 2', () => {
    expect(createStepError(2, form({ city: 'Tirana' }))).toBe('locationRequired');
    expect(createStepError(2, form({ country: 'Albania' }))).toBe('locationRequired');
    expect(createStepError(2, form({ city: 'Tirana', country: 'Albania' }))).toBeNull();
  });
  it('asks for the e-mail on step 3 and nothing on step 4', () => {
    expect(createStepError(3, form({}))).toBe('emailRequired');
    expect(createStepError(4, form({}))).toBeNull();
  });
});

describe('answersForPayment', () => {
  it('turns years into a number and the areas into a trimmed list, and flags the logo', () => {
    const answers = answersForPayment(form({ yearsInBusiness: '7', serviceAreas: 'Tirana, Durrës ,, ' }), true);
    expect(answers.yearsInBusiness).toBe(7);
    expect(answers.serviceAreas).toEqual(['Tirana', 'Durrës']);
    expect(answers._hasLogoFile).toBe(true);
  });
  it('leaves years out and the areas empty when not given', () => {
    const answers = answersForPayment(form({}), false);
    expect(answers.yearsInBusiness).toBeUndefined();
    expect(answers.serviceAreas).toEqual([]);
  });
});

describe('formFromStored', () => {
  it('rebuilds the form from the answers handed to payment', () => {
    const restored = formFromStored({ name: 'Acme', yearsInBusiness: 7, serviceAreas: ['Tirana', 'Durrës'] });
    expect(restored).toMatchObject({ name: 'Acme', type: 'standard', yearsInBusiness: '7', serviceAreas: 'Tirana, Durrës' });
    expect(restored.businessHours).toBe(DEFAULT_BUSINESS_HOURS);
  });
  it('round-trips with answersForPayment', () => {
    const original = form({ name: 'Acme', yearsInBusiness: '3', serviceAreas: 'Tirana, Durrës' });
    expect(formFromStored(answersForPayment(original, false))).toEqual(original);
  });
});

describe('withProfile', () => {
  it('fills the contact fields, using the agency name as the name', () => {
    const filled = withProfile(form({ description: 'kept' }), { email: 'a@b.c', agencyName: 'Acme', city: 'Tirana' });
    expect(filled).toMatchObject({ email: 'a@b.c', name: 'Acme', city: 'Tirana', country: '', description: 'kept' });
  });
});

describe('hasMeaningfulInput and toggleValue', () => {
  it('counts typed text or a chosen logo, not the default choices', () => {
    expect(hasMeaningfulInput(EMPTY_AGENCY_FORM, false)).toBe(false);
    expect(hasMeaningfulInput(EMPTY_AGENCY_FORM, true)).toBe(true);
    expect(hasMeaningfulInput(form({ city: 'Tirana' }), false)).toBe(true);
    expect(hasMeaningfulInput(form({ email: 'a@b.c' }), false)).toBe(false);
  });
  it('adds a missing value and removes a present one', () => {
    expect(toggleValue(['en'], 'sq')).toEqual(['en', 'sq']);
    expect(toggleValue(['en', 'sq'], 'en')).toEqual(['sq']);
  });
});
