/**
 * OpenStreetMap Nominatim, used by the service-area picker to name a clicked
 * point and to place an area typed by name. A third-party service, not our
 * API, so it is called with plain fetch (as before; services/osmService asks
 * with other parameters and would name areas differently).
 */

export const reverseGeocode = async (lat: number, lng: number): Promise<string> => {
  // eslint-disable-next-line no-restricted-syntax -- third-party (Nominatim), not our API
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14&addressdetails=1`,
    { headers: { 'Accept-Language': 'en' } }
  );
  const data = await res.json();
  const a = data.address || {};
  return (
    a.suburb || a.neighbourhood || a.city_district || a.quarter ||
    a.town || a.village || a.city || a.county ||
    data.display_name?.split(',')[0]?.trim() ||
    `${lat.toFixed(3)}, ${lng.toFixed(3)}`
  );
};

export const forwardGeocode = async (name: string): Promise<{ lat: number; lng: number } | null> => {
  try {
    // eslint-disable-next-line no-restricted-syntax -- third-party (Nominatim), not our API
  const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(name)}&format=json&limit=1`,
      { headers: { 'Accept-Language': 'en' } }
    );
    const data = await res.json();
    if (data.length > 0) return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
  } catch {/* ignore */}
  return null;
};
