import { describe, expect, it } from 'vitest';
import { isAgentVerified } from './agentVerification';

describe('isAgentVerified', () => {
    it('is true when the licence status is verified', () => {
        expect(isAgentVerified({ licenseStatus: 'verified' })).toBe(true);
    });

    it('is false for pending, rejected or no licence', () => {
        expect(isAgentVerified({ licenseStatus: 'pending' })).toBe(false);
        expect(isAgentVerified({ licenseStatus: 'rejected' })).toBe(false);
        expect(isAgentVerified({ licenseStatus: 'none' })).toBe(false);
        expect(isAgentVerified({})).toBe(false);
    });

    it('falls back to the legacy licenseVerified flag', () => {
        expect(isAgentVerified({ licenseVerified: true })).toBe(true);
        expect(isAgentVerified({ licenseVerified: false })).toBe(false);
    });

    it('lets the licence status override a stale legacy flag', () => {
        expect(isAgentVerified({ licenseStatus: 'rejected', licenseVerified: true })).toBe(false);
    });
});
