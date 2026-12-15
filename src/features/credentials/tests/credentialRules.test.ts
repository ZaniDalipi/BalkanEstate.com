/** The pure credential rules: dates, the add/edit form's checks and payload, licence countries. */
import { describe, expect, it } from 'vitest';
import { caretAfterDigits, formatCredentialDate, isExpired, isValidDMY, timeUntilExpiry } from '../domain/credentialDates';
import {
  EMPTY_CREDENTIAL_FORM, credentialPayload, documentProblem, formFromCredential, validateCredentialForm,
} from '../domain/credentialForm';
import { canSubmitLicense, licenseCountryName } from '../domain/license';
import { isPrivateDocumentUrl, type Credential } from '../domain/credential';

const now = new Date('2026-01-01T00:00:00Z');

describe('credential dates', () => {
  it('expiry and time left', () => {
    expect(isExpired(undefined, now)).toBe(false);
    expect(isExpired('2025-12-31', now)).toBe(true);
    expect(timeUntilExpiry('2026-01-11T00:00:00Z', now)).toBe('10d');
    expect(timeUntilExpiry('2026-04-01T00:00:00Z', now)).toBe('3mo');
    expect(timeUntilExpiry('2028-06-01T00:00:00Z', now)).toBe('2y');
    expect(timeUntilExpiry('2025-06-01', now)).toBeNull();
  });

  it('reads dates, empty when missing or unreadable', () => {
    expect(formatCredentialDate(undefined)).toBe('');
    expect(formatCredentialDate('nope')).toBe('');
    expect(formatCredentialDate('2024-03-05T12:00:00Z', 'en-GB')).toBe('5 Mar 2024');
  });

  it('DD/MM/YYYY checks real days', () => {
    expect(isValidDMY('29/02/2024')).toBe(true);
    expect(isValidDMY('29/02/2023')).toBe(false);
    expect(isValidDMY('1/2/2024')).toBe(false);
    expect(isValidDMY('01/01/1899')).toBe(false);
  });

  it('keeps the caret after the same digit', () => {
    expect(caretAfterDigits('12/03/2024', 0)).toBe(0);
    expect(caretAfterDigits('12/03/2024', 2)).toBe(2);
    expect(caretAfterDigits('12/03/2024', 3)).toBe(4);
    expect(caretAfterDigits('12/0', 9)).toBe(4);
  });
});

describe('credential form', () => {
  const valid = { ...EMPTY_CREDENTIAL_FORM, title: 'Certified Agent', issuer: 'REA' };

  it('a complete form has no problems', () => {
    expect(validateCredentialForm(valid, null)).toEqual({});
  });

  it('title and issuer are required, with lengths', () => {
    expect(validateCredentialForm(EMPTY_CREDENTIAL_FORM, null)).toEqual({
      title: { key: 'profilePage.credentials.validation.titleRequired', fallback: 'Title is required' },
      issuer: { key: 'profilePage.credentials.validation.issuerRequired', fallback: 'Issuing organization is required' },
    });
    expect(validateCredentialForm({ ...valid, title: 'ab', issuer: 'x' }, null)).toMatchObject({
      title: { key: 'profilePage.credentials.validation.titleMinLength' },
      issuer: { key: 'profilePage.credentials.validation.issuerMinLength' },
    });
    expect(validateCredentialForm({ ...valid, title: 'x'.repeat(121) }, null).title?.key).toBe('profilePage.credentials.validation.titleMaxLength');
  });

  it('dates must be real and expiry after issue', () => {
    expect(validateCredentialForm({ ...valid, issueDate: '31/02/2024' }, null).issueDate?.key).toBe('profilePage.credentials.validation.issueDateFormat');
    expect(validateCredentialForm({ ...valid, expiryDate: '2024' }, null).expiryDate?.key).toBe('profilePage.credentials.validation.expiryDateFormat');
    expect(validateCredentialForm({ ...valid, issueDate: '01/01/2024', expiryDate: '01/01/2024' }, null).expiryDate?.key)
      .toBe('profilePage.credentials.validation.expiryAfterIssue');
    expect(validateCredentialForm({ ...valid, issueDate: '01/01/2024', expiryDate: '02/01/2024' }, null)).toEqual({});
  });

  it('documents: up to 10 MB, photos and PDFs', () => {
    expect(documentProblem({ size: 1024, type: 'application/pdf' })).toBeNull();
    expect(documentProblem({ size: 11 * 1024 * 1024, type: 'image/png' })?.key).toBe('profilePage.credentials.validation.fileTooLarge');
    expect(documentProblem({ size: 1024, type: 'text/plain' })?.key).toBe('profilePage.credentials.validation.fileTypeNotAllowed');
    expect(validateCredentialForm(valid, { size: 1024, type: 'text/plain' }).file?.key).toBe('profilePage.credentials.validation.fileTypeNotAllowed');
  });

  it('sends dates as YYYY-MM-DD and reads them back as DD/MM/YYYY', () => {
    expect(credentialPayload({ ...valid, issueDate: '05/03/2024', expiryDate: '' })).toMatchObject({ issueDate: '2024-03-05', expiryDate: '' });
    const cred = { id: 'c1', type: 'award', title: 'T', issuer: 'I', issueDate: '2024-03-05T00:00:00.000Z', status: 'verified', isPublic: false } as Credential;
    expect(formFromCredential(cred)).toEqual({ type: 'award', title: 'T', issuer: 'I', issueNumber: '', issueDate: '05/03/2024', expiryDate: '', isPublic: false });
  });
});

describe('licence', () => {
  it('names countries and needs both fields', () => {
    expect(licenseCountryName('AL')).toBe('Albania');
    expect(licenseCountryName('ZZ')).toBe('ZZ');
    expect(canSubmitLicense('  ', 'AL')).toBe(false);
    expect(canSubmitLicense('A-1', '')).toBe(false);
    expect(canSubmitLicense('A-1', 'AL')).toBe(true);
  });

  it('private documents open through a signed link', () => {
    expect(isPrivateDocumentUrl('https://api/files/open/abc')).toBe(true);
    expect(isPrivateDocumentUrl('https://cdn/x.pdf')).toBe(false);
    expect(isPrivateDocumentUrl(undefined)).toBe(false);
  });
});
