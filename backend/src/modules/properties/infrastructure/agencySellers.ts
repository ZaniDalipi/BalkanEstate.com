import { Agency } from '../../agencies/models';
import { resolveId } from '../../../shared/utils/idObfuscation';

/** The accounts whose listings belong to an agency: its owner and its agents. */
export async function agencySellerIds(agencyId: string): Promise<unknown[]> {
  const id = resolveId(agencyId);
  const agency = id ? await Agency.findById(id).select('ownerId agents').lean() : null;
  return agency ? [agency.ownerId, ...(agency.agents ?? [])].filter(Boolean) : [];
}
