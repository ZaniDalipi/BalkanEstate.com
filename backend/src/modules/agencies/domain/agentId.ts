import { generateSecureAgentId } from '../../../shared/utils/secureRandom';

// Helper function to generate unique Agent ID using secure random
export function generateAgentId(): string {
  return generateSecureAgentId().replace('AG-', 'AGT-');
}
