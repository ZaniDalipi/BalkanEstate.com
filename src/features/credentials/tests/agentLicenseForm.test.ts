/** The become-an-agent form's checks and what it sends. */
import { describe, expect, it } from 'vitest';
import { agentLicensePayload, agentLicenseProblem, fullPhone, splitPhone, type AgentLicenseInput } from '../domain/agentLicenseForm';

const base: AgentLicenseInput = {
  phoneOnly: false, joining: false, canJoinAgency: true, noLicense: false,
  licenseNumber: '', licenseCountry: '', phoneCountryCode: '+383', phone: '44 123 456',
  agentId: '', agency: '', invitationCode: '', languages: ['English'],
};

describe('become-an-agent form', () => {
  it('splits and joins phone numbers', () => {
    expect(splitPhone('+38344123456', ['+355', '+383'])).toEqual({ code: '+383', local: '44123456' });
    expect(splitPhone('0044', ['+383'])).toBeNull();
    expect(fullPhone('+383', '44 123 456')).toBe('+38344123456');
    expect(fullPhone('+383', '')).toBe('');
  });

  it('the phone is required and 6–12 digits', () => {
    expect(agentLicenseProblem({ ...base, phone: ' ' })?.key).toBe('agentLicense.phoneRequired');
    expect(agentLicenseProblem({ ...base, phone: '123' })?.key).toBe('agentLicense.invalidPhone');
    expect(agentLicenseProblem({ ...base, phoneOnly: true, phone: '1234567890123' })?.key).toBe('agentLicense.invalidPhone');
    expect(agentLicenseProblem(base)).toBeNull();
  });

  it('a licence needs its country, unless there is none', () => {
    expect(agentLicenseProblem({ ...base, licenseNumber: 'A1' })?.key).toBe('agentLicense.countryRequired');
    expect(agentLicenseProblem({ ...base, licenseNumber: 'A1', noLicense: true })).toBeNull();
  });

  it('agency and invitation code go together, and only when joining is allowed', () => {
    expect(agentLicenseProblem({ ...base, agency: 'g1' })?.key).toBe('agentLicense.invitationCodeRequired');
    expect(agentLicenseProblem({ ...base, invitationCode: 'ABC' })?.key).toBe('agentLicense.selectAgencyRequired');
    expect(agentLicenseProblem({ ...base, canJoinAgency: false, agency: 'g1' })).toBeNull();
    expect(agentLicensePayload({ ...base, canJoinAgency: false, agency: 'g1', invitationCode: 'ABC' }))
      .toMatchObject({ selectedAgencyId: undefined, agencyInvitationCode: undefined });
  });

  it('sends the licence only when there is one', () => {
    expect(agentLicensePayload({ ...base, licenseNumber: ' A1 ', licenseCountry: 'XK', agentId: ' 7 ', agency: 'g1', invitationCode: ' ABC ' })).toEqual({
      licenseNumber: 'A1', licenseCountry: 'XK', phone: '+38344123456', agencyInvitationCode: 'ABC',
      agentId: '7', selectedAgencyId: 'g1', languages: ['English'],
    });
    expect(agentLicensePayload({ ...base, licenseNumber: 'A1', licenseCountry: 'XK', noLicense: true, languages: [] })).toEqual({
      licenseNumber: '', licenseCountry: undefined, phone: '+38344123456', agencyInvitationCode: undefined,
      agentId: undefined, selectedAgencyId: undefined, languages: undefined,
    });
    expect(agentLicensePayload({ ...base, phoneOnly: true })).toEqual({ licenseNumber: '', phone: '+38344123456' });
  });
});
