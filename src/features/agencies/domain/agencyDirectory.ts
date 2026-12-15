/** Rules of the agencies directory page: its filters, its order and its headline numbers. */

export type DirectoryFilter = 'all' | 'featured' | 'myAgency';
export type DirectorySort = 'properties' | 'agents' | 'years' | 'name';

export const DIRECTORY_SORTS: readonly DirectorySort[] = ['properties', 'agents', 'years', 'name'];

export const isDirectorySort = (value: string): value is DirectorySort =>
  (DIRECTORY_SORTS as readonly string[]).includes(value);

/** How many agencies the directory asks for. */
export const DIRECTORY_LIMIT = 50;

interface DirectoryAgency {
  name: string;
  totalProperties?: number;
  totalAgents?: number;
  yearsInBusiness?: number;
}

/** The agencies in the chosen order (most first; names A–Z). */
export const sortAgencies = <A extends DirectoryAgency>(agencies: readonly A[], sortBy: DirectorySort): A[] =>
  [...agencies].sort((a, b) => {
    switch (sortBy) {
      case 'properties': return (b.totalProperties || 0) - (a.totalProperties || 0);
      case 'agents': return (b.totalAgents || 0) - (a.totalAgents || 0);
      case 'years': return (b.yearsInBusiness || 0) - (a.yearsInBusiness || 0);
      case 'name': return a.name.localeCompare(b.name);
      default: return 0;
    }
  });

/** Agents and listings across the agencies shown. */
export const directoryTotals = (agencies: readonly DirectoryAgency[]) => ({
  totalAgents: agencies.reduce((sum, a) => sum + (a.totalAgents || 0), 0),
  totalProperties: agencies.reduce((sum, a) => sum + (a.totalProperties || 0), 0),
});

/** The best figures among the agencies shown (zeros when there are none). */
export const directoryLeaders = (agencies: readonly DirectoryAgency[]) => {
  const most = (pick: (a: DirectoryAgency) => number | undefined) =>
    agencies.length === 0 ? 0 : Math.max(...agencies.map(a => pick(a) || 0));
  return {
    mostProperties: most(a => a.totalProperties),
    mostAgents: most(a => a.totalAgents),
    mostExperience: most(a => a.yearsInBusiness),
  };
};

/** A medal for the first three places. */
export const rankMedal = (index: number): 'medal1' | 'medal2' | 'medal3' | null =>
  index === 0 ? 'medal1' : index === 1 ? 'medal2' : index === 2 ? 'medal3' : null;

/** The banner behind a card with no cover and no gradient of its own, by rank. */
export const rankBannerCss = (index: number): string =>
  ['linear-gradient(135deg, #fbbf24, #d97706)', 'linear-gradient(135deg, #cbd5e1, #64748b)', 'linear-gradient(135deg, #fb923c, #ea580c)'][index]
  ?? 'linear-gradient(135deg, #1e293b, #0f172a, #1e1b4b)';
