import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

// Exercise the same pure TypeScript module shipped in the Android web bundle.
const root = new URL('../', import.meta.url);
const source = readFileSync(new URL('src/lib/islands-arrival.ts', root), 'utf8')
  .replace("import coastline from '../assets/malvinas-coast.json';",
    `const coastline = ${readFileSync(new URL('src/assets/malvinas-coast.json', root), 'utf8')};`);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { isInMalvinas, arrivalPlace, arrivalPlaceLine, arrivalDateTime, locationShareText } =
  await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);

const inside = [
  ['Puerto Argentino', -51.6938, -57.86],
  ['Monte Longdon', -51.6685797, -57.9807795],
  ['Darwin', -51.797, -58.974],
  ['Pradera del Ganso', -51.827, -58.973],
  ['Puerto Howard', -51.617, -59.523],
  ['Isla Borbón', -51.30306, -59.62944],
  ['Isla Trinidad', -51.36, -60.1],
  ['Isla de los Leones Marinos', -52.43, -59.08],
  ['Isla Beauchêne', -52.916, -59.2],
];
assert.equal(arrivalPlaceLine('Puerto Argentino', true), 'Lugar: Puerto Argentino');
assert.equal(arrivalPlaceLine('Islas Malvinas, Argentina', true), null);
assert.equal(arrivalPlaceLine('Darwin', true), null);
assert.equal(arrivalPlaceLine('Islas Malvinas, Argentina', false), 'Lugar: Islas Malvinas, Argentina');
const outside = [
  ['Buenos Aires', -34.6037, -58.3816],
  ['Ushuaia', -54.8019, -68.303],
  ['Punta Arenas', -53.1638, -70.9171],
  ['Londres', 51.5074, -0.1278],
  ['Georgias del Sur', -54.28, -36.5],
  ['Mar abierto', -52.7, -60.9],
];
for (const [name, lat, lon] of inside) {
  assert.equal(isInMalvinas(lat, lon), true, `Should recognize ${name}`);
}
for (const [name, lat, lon] of outside) {
  assert.equal(isInMalvinas(lat, lon), false, `Must not recognize ${name} as an arrival`);
}
assert.equal(isInMalvinas(NaN, -58), false);
assert.equal(isInMalvinas(-51.7, Infinity), false);
for (const alias of ['Port Stanley', 'Puerto Stanley', 'Stanley', 'Puerto Argentino', null]) {
  assert.equal(arrivalPlace(-51.6938, -57.86, alias), 'Puerto Argentino');
}
assert.equal(arrivalPlace(-51.617, -59.523, 'Port Howard'), 'Islas Malvinas, Argentina');
assert.equal(arrivalPlace(-51.827, -58.973, 'Stanley district'), 'Islas Malvinas, Argentina');
const midnight = arrivalDateTime(new Date('2026-11-16T01:30:00Z'));
assert.equal(midnight.date, '15/11/2026');
assert.equal(midnight.time, '22:30');
assert.doesNotMatch(locationShareText(true, '0'), /\bkm\b|estoy a /i);
assert.equal(locationShareText(false, '1.900'),
  'Estoy a 1.900 km de Islas Malvinas. Las Malvinas son Argentinas.');
assert.equal(locationShareText(false, '1.900', true), 'Las Malvinas son Argentinas.');
console.log('Arrival checks passed: main islands, outlying islands, outside locations, aliases, privacy of other towns, local date/time and both sharing narratives.');
