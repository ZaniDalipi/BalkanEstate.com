import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { getPublicAgency } from '@/src/features/agencies';

/** Opens the agency's page, handing it the agency; stays put when it can't be read. */
export async function openAgencyPage(agencyId: string | undefined): Promise<void> {
  if (!agencyId) return;
  try {
    const agency = await getPublicAgency(agencyId);
    if (agency) navigate(paths.agencyOf(agency), { state: { agency } });
  } catch {
    // The agency could not be read; stay here.
  }
}
