import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeIPLocation } from './ip-location.ts';

test('GeoJS coordinates are parsed without storing the IP or provider metadata', () => {
  const value = decodeIPLocation({
    latitude: '-34.6037', longitude: '-58.3816', city: 'Buenos Aires',
    region: 'Buenos Aires', country: 'Argentina', country_code: 'AR',
    ip: '192.0.2.1', asn: 1234,
  });
  assert.equal(value.lat, -34.6037);
  assert.equal(value.lon, -58.3816);
  assert.equal(value.address.city, 'Buenos Aires');
  assert.equal(value.country, 'Argentina');
  assert.ok(!('ip' in value) && !('asn' in value));
});

test('absent, blank, nonnumeric and out-of-range coordinates never become zero', () => {
  for (const latitude of [undefined, null, '', ' ', 'unknown', 'NaN', Infinity, '90.1', {}]) {
    assert.throws(() => decodeIPLocation({ latitude, longitude: '0' }), /ip-api-no-coords/);
  }
  for (const longitude of [undefined, null, '', ' ', '181', -181]) {
    assert.throws(() => decodeIPLocation({ latitude: '0', longitude }), /ip-api-no-coords/);
  }
  assert.equal(decodeIPLocation({ latitude: '0', longitude: '0' }).lat, 0);
});

test('country names are localized and missing city data remains missing', () => {
  const result = decodeIPLocation({
    latitude: '51', longitude: '0', country: 'United Kingdom', country_code: 'GB',
  });
  assert.equal(result.country, 'Reino Unido');
  assert.equal(result.address.city, '');
});
