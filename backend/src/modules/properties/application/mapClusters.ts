import { chooseGrid, joinOverlapping, snapToGrid, type MapGroup } from '../domain/mapGrid';
import { chosenStatuses, mapArea } from '../domain/searchConditions';
import { findListings } from '../infrastructure/listingRepository';
import { countByCell } from '../infrastructure/mapGroups';
import { toListingCards } from './listingCards';
import { buildSearchFilter } from './searchFilter';

const DEFAULT_ZOOM = 7;
/** Promoted listings always keep a pin of their own, up to this many in one view. */
const MAX_PROMOTED = 100;

export interface MapClusters {
  /** Every matching listing in the area. */
  total: number;
  clusters: MapGroup[];
  /** The ones drawn as pins: promoted, or alone in their spot. */
  listings: unknown[];
}

/**
 * What the map draws for a view too full for one pin each: true counts per
 * spot, and pins for the listings that stand alone. Answers the same question
 * as the listing search: on the market only, unless sold or let homes are asked for.
 */
export async function mapClusters(query: Record<string, unknown>): Promise<MapClusters> {
  const area = mapArea(query);
  const zoom = Number(query.zoom);
  const grid = chooseGrid(query.zoom && Number.isFinite(zoom) ? zoom : DEFAULT_ZOOM, area ?? undefined);
  const snapped = area ? Object.fromEntries(Object.entries(snapToGrid(area, grid)).map(([edge, at]) => [edge, String(at)])) : {};
  const { conditions } = await buildSearchFilter({ ...query, ...snapped });
  const counted = [...conditions, { status: { $in: chosenStatuses(query.saleStatus) ?? ['active'] } }];

  const promoted = await findListings([...counted, { isPromoted: true, promotionEndDate: { $gt: new Date() } }], MAX_PROMOTED);
  const cells = await countByCell([...counted, { _id: { $nin: promoted.map((p) => p._id) } }], grid);

  const groups = joinOverlapping(cells, grid.zoom);
  const aloneIds = groups.filter(({ count }) => count === 1).map(({ firstId }) => firstId);
  const alone = aloneIds.length > 0 ? await findListings([{ _id: { $in: aloneIds } }], aloneIds.length) : [];

  return {
    total: promoted.length + cells.reduce((sum, { count }) => sum + count, 0),
    clusters: groups.filter(({ count }) => count > 1).map(({ firstId: _firstId, ...group }) => group),
    listings: await toListingCards([...promoted, ...alone]),
  };
}
