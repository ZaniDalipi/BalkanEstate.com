import { useCallback, useRef } from 'react';
import { createParser, useQueryState } from 'nuqs';
import { AREA_PARAM, readAreaParam, writeAreaParam } from '../../domain/drawnArea';

const parser = createParser({
    parse: readAreaParam,
    serialize: (json) => writeAreaParam(json) ?? '',
    eq: (a, b) => writeAreaParam(a) === writeAreaParam(b),
});

export type SetDrawnArea = (json: string | null, history?: 'push' | 'replace') => void;

/** The area drawn on the map. It is part of the search, so the link holds it: Back, reload and a shared link show it again. */
export function useDrawnArea(): [string | null, SetDrawnArea] {
    const [area, setArea] = useQueryState(AREA_PARAM, parser);
    const latest = useRef(area);
    latest.current = area;
    const setDrawnArea = useCallback<SetDrawnArea>((json, history = 'push') => {
        const next = writeAreaParam(json);
        if (next === writeAreaParam(latest.current)) return;
        void setArea(next && readAreaParam(next), { history });
    }, [setArea]);
    return [area, setDrawnArea];
}
