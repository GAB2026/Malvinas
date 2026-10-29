/** Keep the locality, its containing jurisdiction and country without duplicates. */
export function locationLabel(address: Record<string, string | undefined>): string | null {
  const locality = address.city || address.town || address.village
    || address.municipality || address.hamlet || address.suburb;
  const jurisdiction = address.state || address.province || address.region
    || address.state_district || address.county;
  const parts = [locality, jurisdiction, address.country].filter(
    (part): part is string => Boolean(part?.trim()),
  );
  const seen = new Set<string>();
  const unique = parts.filter((part) => {
    const key = part.trim().toLocaleLowerCase('es');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return unique.join(', ') || null;
}
