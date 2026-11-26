/** GeoJS returns coordinates as strings. Reject missing or unusable locations. */
export function decodeIPLocation(data: Record<string, unknown>) {
  const coordinate = (value: unknown, limit: number): number => {
    if ((typeof value !== 'string' && typeof value !== 'number')
      || String(value).trim() === '') throw new Error('ip-api-no-coords');
    const result = Number(value);
    if (!Number.isFinite(result) || Math.abs(result) > limit) {
      throw new Error('ip-api-no-coords');
    }
    return result;
  };
  const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
  const countryCode = text(data.country_code);
  let country = text(data.country);
  if (countryCode) {
    try {
      country = new Intl.DisplayNames(['es'], { type: 'region' }).of(countryCode) || country;
    } catch { /* Keep the provider's name if this country code is not supported. */ }
  }
  return {
    lat: coordinate(data.latitude, 90),
    lon: coordinate(data.longitude, 180),
    address: {
      city: text(data.city), state: text(data.region), country, country_code: countryCode,
    },
    country,
  };
}
