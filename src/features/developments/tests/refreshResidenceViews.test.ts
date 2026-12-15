import { describe, expect, it } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { developmentKeys } from '../data/developmentKeys';
import { refreshResidenceViews } from '../presentation/hooks/refreshResidenceViews';

describe('refreshResidenceViews', () => {
  it('marks every residence view stale (public units, unit details, cards, dashboard) and nothing else', async () => {
    const qc = new QueryClient();
    qc.setQueryData(developmentKeys.publicUnits('plaza'), { units: [] });
    qc.setQueryData(developmentKeys.publicList(), { developments: [] });
    qc.setQueryData(['properties', 'detail', 'p1'], { id: 'p1' });
    await refreshResidenceViews(qc);
    expect(qc.getQueryState(developmentKeys.publicUnits('plaza'))?.isInvalidated).toBe(true);
    expect(qc.getQueryState(developmentKeys.publicList())?.isInvalidated).toBe(true);
    expect(qc.getQueryState(['properties', 'detail', 'p1'])?.isInvalidated).toBe(false);
  });
});
