import coastline from '../assets/malvinas-coast.json';

type Point = readonly number[];
const polygons = coastline as number[][][][];
const RADIANS = Math.PI / 180;

function insideRing(lon: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) &&
      lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function distanceToSegmentKm(lon: number, lat: number, a: Point, b: Point): number {
  const scaleX = 111.32 * Math.cos(lat * RADIANS);
  const ax = (a[0] - lon) * scaleX, ay = (a[1] - lat) * 111.32;
  const bx = (b[0] - lon) * scaleX, by = (b[1] - lat) * 111.32;
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(ax + t * dx, ay + t * dy);
}

/**
 * Offline land polygons, not a distance-to-Monte-Longdon threshold or a
 * country-name comparison. A 2 km shoreline margin accounts for the generalized
 * coastline and GPS drift; it is not an assertion of maritime boundaries.
 * Data: Natural Earth 1:10m, public domain (see malvinas-coast.README.md).
 */
export function isInMalvinas(lat: number, lon: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) ||
      lat < -53.1 || lat > -50.8 || lon < -61.6 || lon > -57.5) return false;
  return polygons.some((polygon) => {
    if (insideRing(lon, lat, polygon[0]) &&
        !polygon.slice(1).some(ring => insideRing(lon, lat, ring))) return true;
    const ring = polygon[0];
    return ring.some((a, i) =>
      distanceToSegmentKm(lon, lat, a, ring[(i + 1) % ring.length]) <= 2);
  });
}

/** No other island settlement is ever printed in arrival mode. */
export function arrivalPlace(lat: number, lon: number, geocodedLabel?: string | null): string {
  const cityDistance = Math.hypot((lat + 51.6938) * 111.32, (lon + 57.86) * 69);
  const namedStanley = /\b(?:(?:port|puerto)\s+)?stanley\b|\bpuerto argentino\b/i
    .test(geocodedLabel ?? '');
  return cityDistance <= 3.5 || (namedStanley && cityDistance <= 8)
    ? 'Puerto Argentino'
    : 'Islas Malvinas, Argentina';
}

export function arrivalDateTime(at: Date): { date: string; time: string } {
  const options = { timeZone: 'Atlantic/Stanley' };
  return {
    date: at.toLocaleDateString('es-AR', {
      ...options, day: '2-digit', month: '2-digit', year: 'numeric',
    }),
    time: at.toLocaleTimeString('es-AR', {
      ...options, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }),
  };
}

/** iPhone recognition omits the entire place row outside Puerto Argentino. */
export function arrivalPlaceLine(place: string, ios = false): string | null {
  return ios && place !== 'Puerto Argentino' ? null : `Lugar: ${place}`;
}

export function locationShareText(
  arrived: boolean,
  formattedDistance: string,
  omitDistance = false,
): string {
  return arrived
    ? 'Estoy en las Islas Malvinas Argentina. Las Malvinas son Argentinas.'
    : omitDistance
      ? 'Las Malvinas son Argentinas.'
      : `Estoy a ${formattedDistance} km de Islas Malvinas. Las Malvinas son Argentinas.`;
}
