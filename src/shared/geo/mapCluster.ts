/** Listings standing close together on the map, counted by the server. */
export interface MapCluster {
  lat: number;
  lng: number;
  count: number;
  /** The smallest box that holds them all. */
  south: number;
  west: number;
  north: number;
  east: number;
}
