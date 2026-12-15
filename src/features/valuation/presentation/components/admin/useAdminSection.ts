import { useQuery } from '@tanstack/react-query';
import { referralKeys } from '@/src/shared/query/queryKeys';
import { fetchAdminSection } from '../../../data/referralApi';

type Section = Parameters<typeof fetchAdminSection>[0];

export const useAdminSection = <T,>(section: Section, enabled = true) =>
  useQuery({ queryKey: referralKeys.admin(section), queryFn: () => fetchAdminSection<T>(section), enabled, retry: false });
