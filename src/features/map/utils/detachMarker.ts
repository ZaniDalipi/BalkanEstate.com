/**
 * Takes a Google marker (or shape) off the map without letting a teardown
 * error escape.
 *
 * When the map is unmounted (leaving a page, switching to the list view) its
 * container is already out of the document by the time our cleanup runs. The
 * Maps SDK then throws from inside `marker.map = null`
 * ("Cannot read properties of undefined (reading 'getRootNode')"), and an
 * error thrown during unmount takes the whole page down. The marker is going
 * away with the map either way, so the error is safe to ignore here.
 */

type Detachable =
  | { map?: google.maps.Map | null }
  | { setMap: (map: google.maps.Map | null) => void };

/** Detaches one marker; returns false when the SDK threw while doing so. */
export function detachMarker(marker: Detachable | null | undefined): boolean {
  if (!marker) return true;
  try {
    if ('setMap' in marker && typeof marker.setMap === 'function') marker.setMap(null);
    else (marker as { map: google.maps.Map | null }).map = null;
    return true;
  } catch {
    return false;
  }
}

/** Detaches every marker, carrying on past any that throw. */
export function detachMarkers(markers: Iterable<Detachable | null | undefined>): void {
  for (const marker of markers) detachMarker(marker);
}

/** Runs a teardown step (e.g. `clusterer.clearMarkers()`), ignoring SDK errors. */
export function safeTeardown(step: () => void): boolean {
  try {
    step();
    return true;
  } catch {
    return false;
  }
}
