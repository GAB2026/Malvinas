import test from 'node:test';
import assert from 'node:assert/strict';
import { locationLabel } from './location-label.ts';

test('locality, containing province, and country', () => {
  assert.equal(locationLabel({
    town: 'City Bell', state: 'Buenos Aires', country: 'Argentina',
  }), 'City Bell, Buenos Aires, Argentina');
});

test('city jurisdiction and country are not repeated', () => {
  assert.equal(locationLabel({
    city: 'Buenos Aires', state: 'Buenos Aires', country: 'Argentina',
  }), 'Buenos Aires, Argentina');
});

test('handles other countries and administrative names', () => {
  assert.equal(locationLabel({
    village: 'Sample', province: 'Ontario', country: 'Canadá',
  }), 'Sample, Ontario, Canadá');
  assert.equal(locationLabel({
    municipality: 'Ejemplo', county: 'Jurisdicción', country: 'País',
  }), 'Ejemplo, Jurisdicción, País');
});

test('missing locality does not fabricate one', () => {
  assert.equal(locationLabel({ state: 'Buenos Aires', country: 'Argentina' }),
    'Buenos Aires, Argentina');
  assert.equal(locationLabel({ country: 'Argentina' }), 'Argentina');
  assert.equal(locationLabel({}), null);
});
