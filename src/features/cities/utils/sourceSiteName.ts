/**
 * The site a neighbourhood's source page lives on, named for a link label.
 * Only pages OpenStreetMap ties to the neighbourhood reach here: its
 * Wikipedia article, its Wikidata item, or the OSM object itself.
 */
export function sourceSiteName(url: string): string | null {
  let host: string;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    host = parsed.hostname;
  } catch {
    return null;
  }
  if (host.endsWith('.wikipedia.org')) return 'Wikipedia';
  if (host === 'www.wikidata.org') return 'Wikidata';
  if (host === 'www.openstreetmap.org') return 'OpenStreetMap';
  return null;
}
