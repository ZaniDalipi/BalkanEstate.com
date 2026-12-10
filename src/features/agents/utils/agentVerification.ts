import type { Agent } from '@/types';

type LicenseFields = Pick<Agent, 'licenseStatus' | 'licenseVerified'>;

/**
 * An agent is verified when an admin has approved their licence. The newer
 * `licenseStatus` wins; older records only carry the `licenseVerified` flag.
 */
export function isAgentVerified(agent: LicenseFields): boolean {
    if (agent.licenseStatus) return agent.licenseStatus === 'verified';
    return agent.licenseVerified === true;
}
