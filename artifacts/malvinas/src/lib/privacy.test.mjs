import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const policy = readFileSync(new URL('../../public/privacy.html', import.meta.url), 'utf8');

test('bundled and public documentation policies are identical', () => {
  const docs = readFileSync(new URL('../../../../docs/malvinas-privacy.html', import.meta.url), 'utf8');
  assert.equal(policy, docs);
});

test('policy discloses external location, fonts, and updates services', () => {
  for (const provider of ['Nominatim', 'ipapi.co', 'Google Fonts', 'Google Play']) {
    assert.ok(policy.includes(provider), provider);
  }
  for (const subject of ['latitud y longitud', 'dirección IP', 'nombre de localidad',
    'archivos temporales', 'borrar la caché', 'aplicación destinataria']) {
    assert.ok(policy.includes(subject), subject);
  }
});

test('policy no longer promises location is never transmitted', () => {
  assert.ok(!policy.includes('Esa información nunca abandona tu dispositivo'));
  assert.ok(!policy.includes('No se envía a ningún servidor externo'));
  assert.ok(!policy.includes('El mapa interactivo'));
  assert.ok(!policy.includes('Falkland'));
  assert.ok(policy.includes('partido o jurisdicción equivalente'));
});
