import { registerPlugin } from '@capacitor/core';
import { locationLabel } from './location-label';
import { decodeIPLocation } from './ip-location';

interface GeocodedPlace {
  lat: number;
  lon: number;
  address: Record<string, string>;
}

const LocalGeocoder = registerPlugin<{
  reverse(options: { lat: number; lon: number }): Promise<GeocodedPlace>;
  search(options: { query: string }): Promise<GeocodedPlace>;
}>('LocalGeocoder');

/** Native Apple geocoding: no request to the public Nominatim service on iOS. */
export async function reverseOnIOS(lat: number, lon: number): Promise<string | null> {
  try {
    const place = await LocalGeocoder.reverse({ lat, lon });
    return locationLabel(place.address);
  } catch {
    // Distance remains available even when a place name cannot be retrieved.
    return null;
  }
}

export async function searchOnIOS(query: string) {
  const place = await LocalGeocoder.search({ query });
  return {
    lat: place.lat, lon: place.lon,
    displayName: locationLabel(place.address) || 'Ubicación seleccionada',
  };
}

/** Session-only reuse; do not persist IP addresses or full provider responses. */
let ipResult: Awaited<ReturnType<typeof requestIPLocation>> | null = null;
let ipExpiresAt = 0;
let ipPending: ReturnType<typeof requestIPLocation> | null = null;

async function requestIPLocation() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch('https://get.geojs.io/v1/ip/geo.json', {
      signal: controller.signal, credentials: 'omit', cache: 'no-store',
      referrerPolicy: 'no-referrer',
    });
    if (!response.ok) throw new Error('ip-api-failed');
    const place = decodeIPLocation(await response.json());
    return {
      lat: place.lat, lon: place.lon,
      city: locationLabel(place.address) || '',
      country: place.country,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function ipOnIOS() {
  if (ipResult && Date.now() < ipExpiresAt) return ipResult;
  if (!ipPending) {
    ipPending = requestIPLocation().then((result) => {
      ipResult = result;
      ipExpiresAt = Date.now() + 60_000;
      return result;
    }).finally(() => { ipPending = null; });
  }
  return ipPending;
}
