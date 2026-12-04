import { describe, expect, it } from 'vitest';
import {
  dialogAnswersForCreate, dialogFormFromStored, dialogHasInput, dialogStepErrors, dialogStepKey, dialogWithProfile, emptyDialogForm,
} from '../domain/agencyDialogForm';

const form = (patch: Partial<ReturnType<typeof emptyDialogForm>>) => ({ ...emptyDialogForm(), ...patch });

describe('dialogStepErrors', () => {
  it('names each missing field of the step', () => {
    expect(dialogStepErrors(1, form({}))).toEqual({ name: 'nameRequired' });
    expect(dialogStepErrors(2, form({}))).toEqual({ country: 'countryRequired', city: 'cityRequired' });
    expect(dialogStepErrors(2, form({ country: 'Albania', city: 'Tirana' }))).toEqual({});
  });
  it('checks the e-mail format and the website scheme on step 3', () => {
    expect(dialogStepErrors(3, form({}))).toEqual({ email: 'emailRequired' });
    expect(dialogStepErrors(3, form({ email: 'nope', website: 'www.a.al' }))).toEqual({ email: 'emailInvalid', website: 'websiteInvalid' });
    expect(dialogStepErrors(3, form({ email: 'a@b.al', website: 'https://a.al' }))).toEqual({});
  });
  it('asks nothing on the optional steps', () => {
    expect(dialogStepErrors(4, form({}))).toEqual({});
    expect(dialogStepErrors(5, form({}))).toEqual({});
  });
});

describe('prefill', () => {
  it('rebuilds the form from an earlier attempt, map position included', () => {
    const restored = dialogFormFromStored({ name: 'Acme', lat: 41.3, lng: 19.8, yearsInBusiness: 4 });
    expect(restored).toMatchObject({ name: 'Acme', lat: 41.3, lng: 19.8, yearsInBusiness: '4', registrationNumber: '' });
    expect(restored.businessHours.sunday).toBe('Closed');
  });
  it('fills only what is still empty from the profile', () => {
    const filled = dialogWithProfile(form({ name: 'Typed' }), { agencyName: 'Profile', email: 'a@b.al' });
    expect(filled).toMatchObject({ name: 'Typed', email: 'a@b.al' });
  });
  it('gives each new form its own business hours', () => {
    const a = emptyDialogForm();
    a.businessHours.monday = 'x';
    expect(emptyDialogForm().businessHours.monday).toBe('9:00 AM - 6:00 PM');
  });
});

describe('dialogHasInput, dialogAnswersForCreate and dialogStepKey', () => {
  it('counts the e-mail and phone too (unlike the page form)', () => {
    expect(dialogHasInput(form({}), false)).toBe(false);
    expect(dialogHasInput(form({ phone: '+355' }), false)).toBe(true);
    expect(dialogHasInput(form({}), true)).toBe(true);
  });
  it('sends years as a number', () => {
    expect(dialogAnswersForCreate(form({ yearsInBusiness: '12' })).yearsInBusiness).toBe(12);
    expect(dialogAnswersForCreate(form({})).yearsInBusiness).toBeUndefined();
  });
  it('turns a step label into its translation key', () => {
    expect(dialogStepKey('Agency Info')).toBe('agencyInfo');
    expect(dialogStepKey('Online')).toBe('online');
  });
});
