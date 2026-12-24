import { useParams } from 'react-router-dom';
import { HOW_IT_WORKS_TABS } from '@/src/shared/constants/app.constants';
import type { HowItWorksTab } from '@/src/shared/types/models';

/** The tab the address names; the getting-started tab for a missing or unknown one. */
export function useActiveTab(): HowItWorksTab {
  const { tab } = useParams();
  return HOW_IT_WORKS_TABS.includes(tab as typeof HOW_IT_WORKS_TABS[number]) ? (tab as HowItWorksTab) : 'getting-started';
}
