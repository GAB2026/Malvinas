type Address = Record<string, string | undefined>;

// Nominatim's fields vary by country. Prefer administrative areas over settlements.
const districtFields: Record<string, string[]> = {
  ar: ['state_district', 'county', 'municipality', 'city'],
  br: ['municipality', 'city', 'town', 'county', 'state_district'],
  mx: ['municipality', 'county', 'city', 'state_district'],
  es: ['municipality', 'city', 'town', 'county', 'state_district'],
  in: ['state_district', 'county', 'municipality', 'city'],
};
const defaultDistrictFields = ['county', 'municipality', 'state_district', 'city'];

/** Display locality, district/municipality, province/region, country without duplicates. */
export function locationLabel(address: Record<string, string | undefined>): string | null {
  let locality = address.town || address.village || address.city || address.municipality;
  const countryCode = address.country_code?.trim().toLowerCase()
    || (address.country?.trim().toLowerCase() === 'argentina' ? 'ar' : '');
  const fields = districtFields[countryCode] ?? defaultDistrictFields;
  let district = fields.map((field: keyof Address) => address[field]?.trim()).find(Boolean);
  const jurisdiction = address.province || address.state || address.region;

  if (countryCode === 'ar') {
    locality = locality?.replace(/^(?:partido(?: del?)?|municipalidad de|municipio de)\s+/i, '');
    // The autonomous capital is itself a province-equivalent, not one of its comunas.
    if (address['ISO3166-2-lvl4'] === 'AR-C'
      || /ciudad aut[oó]noma de buenos aires/i.test(jurisdiction ?? '')) {
      district = undefined;
    } else {
      district = district?.replace(/^(?:partido(?: del?)?|municipalidad de|municipio de)\s+/i, '');
    }
  }
  const parts = [locality, district, jurisdiction, address.country].filter(
    (part): part is string => Boolean(part?.trim()),
  );
  const seen = new Set<string>();
  const unique = parts.filter((part) => {
    const key = part.trim().toLocaleLowerCase('es');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return unique.map((part) => part.trim()).join(', ') || null;
}
