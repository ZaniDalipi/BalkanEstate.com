import { useEffect, useRef, useState, type RefObject } from 'react';
import { searchLocation } from '@/src/infrastructure/geo/osmService';
import type { NominatimResult } from '@/src/shared/types/models';
import { canonicalPlaceName, formatGeocodedPlace } from '@/shared/geo';
import type { PickedPlace } from '../../domain/valuationForm';

/** Wait this long after the last keystroke before asking the geocoder. */
const SEARCH_DELAY_MS = 400;
const MIN_QUERY_LENGTH = 3;
const MAX_RESULTS = 6;

/**
 * Address search for the valuation form: debounced geocoder lookups, the open
 * dropdown, and turning a picked result into a place. The dropdown closes on a
 * press outside `containerRef`.
 */
export function useLocationSearch(containerRef: RefObject<HTMLElement | null>, onPick: (place: PickedPlace) => void) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const changeQuery = (next: string) => {
    setQuery(next);
    setShowResults(true);
    if (timer.current) clearTimeout(timer.current);
    if (next.trim().length < MIN_QUERY_LENGTH) {
      setResults([]);
      return;
    }
    timer.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        setResults((await searchLocation(next)).slice(0, MAX_RESULTS));
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, SEARCH_DELAY_MS);
  };

  /**
   * The city and country come from the geocoder's structured address where it
   * gave one, rather than being guessed by counting commas backwards through a
   * display name (that put postcodes and "Region" strings into the city field).
   * The field then shows the clean label ("Rruga Ismail Qemali, Vlorë, Albania").
   */
  const pick = (result: NominatimResult) => {
    setShowResults(false);
    setResults([]);
    const label = formatGeocodedPlace(result);
    setQuery(label.full);
    const details = result.address;
    const settlement = details?.city || details?.town || details?.village || details?.municipality;
    // Without structured details, the cleaned label's last part is the country
    // and the one before it the nearest settlement.
    const parts = label.full.split(',').map(part => part.trim()).filter(Boolean);
    onPick({
      address: label.full,
      city: canonicalPlaceName(settlement || parts[parts.length - 2] || ''),
      country: canonicalPlaceName(details?.country || parts[parts.length - 1] || ''),
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
    });
  };

  const reopen = () => { if (results.length > 0) setShowResults(true); };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setShowResults(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [containerRef]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return { query, changeQuery, results, isSearching, showResults, pick, reopen };
}
