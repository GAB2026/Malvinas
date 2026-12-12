import test from 'node:test';
import assert from 'node:assert/strict';
import { locationLabel } from './location-label.ts';

test('locality first, then Argentine partido, province and country', () => {
  assert.equal(locationLabel({
    town: 'City Bell', city: 'La Plata', suburb: 'Un barrio', road: 'Una calle',
    state_district: 'Partido de La Plata', state: 'Buenos Aires',
    country: 'Argentina', country_code: 'ar',
  }), 'City Bell, La Plata, Buenos Aires, Argentina');
  assert.equal(locationLabel({
    town: 'City Bell', municipality: 'Partido de La Plata',
    state: 'Buenos Aires', country: 'Argentina',
  }), 'City Bell, La Plata, Buenos Aires, Argentina');
});

test('iOS sublocality appears before its parent city without repeating the partido', () => {
  assert.equal(locationLabel({
    town: 'City Bell', city: 'La Plata', county: 'La Plata',
    state: 'Buenos Aires', country: 'Argentina', country_code: 'ar',
  }), 'City Bell, La Plata, Buenos Aires, Argentina');
});

test('city jurisdiction and country are not repeated', () => {
  assert.equal(locationLabel({
    city: 'Buenos Aires', state: 'Buenos Aires', country: 'Argentina',
  }), 'Buenos Aires, Argentina');
  assert.equal(locationLabel({
    municipality: 'Partido de La Plata', state_district: 'Partido de La Plata',
    state: 'Buenos Aires', country: 'Argentina',
  }), 'La Plata, Buenos Aires, Argentina');
});

test('handles other countries and administrative names', () => {
  assert.equal(locationLabel({
    village: 'Sample', province: 'Ontario', country: 'Canadá',
  }), 'Sample, Ontario, Canadá');
  assert.equal(locationLabel({
    municipality: 'Ejemplo', county: 'Jurisdicción', country: 'País',
  }), 'Ejemplo, Jurisdicción, País');
});

test('missing administrative levels are omitted, without inventing them', () => {
  assert.equal(locationLabel({ state: 'Buenos Aires', country: 'Argentina' }),
    'Buenos Aires, Argentina');
  assert.equal(locationLabel({ country: 'Argentina' }), 'Argentina');
  assert.equal(locationLabel({}), null);
  assert.equal(locationLabel({
    town: 'Localidad', suburb: 'Barrio', hamlet: 'Paraje',
    state: 'Buenos Aires', country: 'Argentina',
  }), 'Localidad, Buenos Aires, Argentina');
});

test('municipality in Brazil and Mexico, county in US and UK, department in France', () => {
  const examples = [
    [{ country_code: 'br', city: 'São Paulo', suburb: 'Pinheiros', county: 'Região Imediata de São Paulo', state: 'São Paulo', country: 'Brasil' }, 'São Paulo, Brasil'],
    [{ country_code: 'mx', municipality: 'Mérida', village: 'Cholul', state: 'Yucatán', country: 'México' }, 'Cholul, Mérida, Yucatán, México'],
    [{ country_code: 'us', city: 'Pasadena', county: 'Los Angeles County', state: 'California', country: 'Estados Unidos' }, 'Pasadena, Los Angeles County, California, Estados Unidos'],
    [{ country_code: 'gb', town: 'Guildford', county: 'Surrey', state: 'Inglaterra', country: 'Reino Unido' }, 'Guildford, Surrey, Inglaterra, Reino Unido'],
    [{ country_code: 'fr', village: 'Un pueblo', county: 'Gironde', state: 'Nouvelle-Aquitaine', country: 'Francia' }, 'Un pueblo, Gironde, Nouvelle-Aquitaine, Francia'],
    [{ country_code: 'es', municipality: 'Granada', province: 'Granada', state: 'Andalucía', country: 'España' }, 'Granada, España'],
    [{ country_code: 'in', state_district: 'Pune', county: 'Haveli', state: 'Maharashtra', country: 'India' }, 'Pune, Maharashtra, India'],
  ];
  for (const [address, expected] of examples) assert.equal(locationLabel(address), expected);
});

test('autonomous capital does not show a smaller comuna', () => {
  assert.equal(locationLabel({
    county: 'Comuna 1', suburb: 'Retiro',
    state: 'Ciudad Autónoma de Buenos Aires', 'ISO3166-2-lvl4': 'AR-C',
    country: 'Argentina', country_code: 'ar',
  }), 'Ciudad Autónoma de Buenos Aires, Argentina');
});
