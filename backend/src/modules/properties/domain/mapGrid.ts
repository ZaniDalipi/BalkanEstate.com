/**
 * The grid listings are grouped on when a map view holds too many to draw one
 * by one. Pure. Cells are fixed to the globe, not to the view, so moving the
 * map never regroups what stays on screen.
 */

export interface MapArea {
  south: number;
  west: number;
  north: number;
  east: number;
}

/** Listings that share a spot on the map, and the smallest box holding them. */
export interface MapGroup extends MapArea {
  lat: number;
  lng: number;
  count: number;
}

export interface Grid {
  zoom: number;
  /** Size of a cell in degrees. */
  lat: number;
  lng: number;
}

const CELL_PX = 64;
/** Groups closer than this would draw on top of each other. */
const MIN_GAP_PX = 52;
const MIN_ZOOM = 3;
/** Closer in, the map draws every listing itself. */
const MAX_ZOOM = 15;
/** More cells than the largest screen shows; a wider question gets a coarser grid. */
const MAX_CELLS = 4000;
/** Everything the site covers, for a request that names no area. */
const REGION: MapArea = { south: 34, west: 13, north: 49, east: 31 };
/** A degree of latitude is taller on screen than one of longitude: by 1/cos(lat), near this at 41°. */
const LAT_PER_LNG = 0.75;

function gridAt(zoom: number): Grid {
  const lng = (360 * CELL_PX) / (256 * 2 ** zoom);
  return { zoom, lng, lat: lng * LAT_PER_LNG };
}

const cellsIn = (area: MapArea, grid: Grid): number =>
  Math.ceil((area.east - area.west) / grid.lng + 1) * Math.ceil((area.north - area.south) / grid.lat + 1);

/** The grid for a zoom, made coarser until the area has a bounded number of cells. */
export function chooseGrid(rawZoom: number, area: MapArea = REGION): Grid {
  let zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(rawZoom)));
  while (zoom > MIN_ZOOM && cellsIn(area, gridAt(zoom)) > MAX_CELLS) zoom -= 1;
  return gridAt(zoom);
}

/** The area grown to whole cells, so a group at its edge is still counted in full. */
export function snapToGrid(area: MapArea, grid: Grid): MapArea {
  return {
    south: Math.floor(area.south / grid.lat) * grid.lat,
    west: Math.floor(area.west / grid.lng) * grid.lng,
    north: Math.ceil(area.north / grid.lat) * grid.lat,
    east: Math.ceil(area.east / grid.lng) * grid.lng,
  };
}

/** Web Mercator pixels at a zoom: how far apart two spots are drawn. */
function toPixels({ lat, lng }: { lat: number; lng: number }, zoom: number): { x: number; y: number } {
  const size = 256 * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * size, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size };
}

/** `a` with `b` counted in; `a` keeps its spot, so joining never starts a chain. */
const join = <T extends MapGroup>(a: T, b: T): T => ({
  ...a,
  count: a.count + b.count,
  south: Math.min(a.south, b.south),
  west: Math.min(a.west, b.west),
  north: Math.max(a.north, b.north),
  east: Math.max(a.east, b.east),
});

/** Joins groups that would overlap on screen, largest first; no listing is lost. */
export function joinOverlapping<T extends MapGroup>(groups: readonly T[], zoom: number): T[] {
  const joined: { group: T; x: number; y: number }[] = [];
  for (const group of [...groups].sort((a, b) => b.count - a.count)) {
    const spot = toPixels(group, zoom);
    const near = joined.find(({ x, y }) => Math.hypot(x - spot.x, y - spot.y) < MIN_GAP_PX);
    if (near) near.group = join(near.group, group);
    else joined.push({ group, ...spot });
  }
  return joined.map(({ group }) => group);
}
