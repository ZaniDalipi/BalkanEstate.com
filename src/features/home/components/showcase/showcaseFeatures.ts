import { paths } from '@/src/app/router/paths';
import type { SoftIconName } from '@/src/shared/illustrations';
import type { SearchPageState } from '@/src/shared/types/app.types';
import type { ShowcaseTone } from './showcaseTones';

/** What a feature tile does: open the page that has the feature, set up to show it, or pick a language in place. */
export type ShowcaseAction =
  | { kind: 'page'; path: string; search?: Partial<SearchPageState> }
  | { kind: 'language' };

export interface ShowcaseFeature {
  id: string;
  tone: ShowcaseTone;
  icon: SoftIconName;
  action: ShowcaseAction;
}

/** The platform features on the showcase tablet, each leading straight to where it lives. */
export const SHOWCASE_FEATURES: readonly ShowcaseFeature[] = [
  { id: 'aiSearch', tone: 'blue', icon: 'sparkles', action: { kind: 'page', path: paths.search(), search: { searchMode: 'ai' } } },
  { id: '3dMap', tone: 'emerald', icon: 'mapGrid', action: { kind: 'page', path: paths.search(), search: { searchMode: 'manual', mobileView: 'map' } } },
  { id: 'messaging', tone: 'violet', icon: 'chat', action: { kind: 'page', path: paths.inbox() } },
  { id: 'valuation', tone: 'amber', icon: 'chart', action: { kind: 'page', path: paths.valuation() } },
  { id: 'calculators', tone: 'rose', icon: 'calculator', action: { kind: 'page', path: paths.mortgageCalculator() } },
  { id: 'promotions', tone: 'indigo', icon: 'star', action: { kind: 'page', path: paths.pricing() } },
  { id: 'languages', tone: 'sky', icon: 'globe', action: { kind: 'language' } },
  { id: 'profiles', tone: 'teal', icon: 'users', action: { kind: 'page', path: paths.agents() } },
];

/** Where each of the three steps leads: find a home, meet the agents, then the buyer's guide to closing. */
export const SHOWCASE_STEP_PATHS = [paths.search(), paths.agents(), paths.howItWorks('buyers')] as const;
