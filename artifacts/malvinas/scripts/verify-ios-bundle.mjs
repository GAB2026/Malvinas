import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'dist/public');
const marker = JSON.parse(readFileSync(path.join(output, 'ios-build.json'), 'utf8'));
assert.equal(marker.target, 'ios', 'Ejecutá build:ios antes de ios:sync.');
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const legacyHashes = new Set(['default-bg.jpg', 'arrival-recognition.jpg'].map(
  (file) => hash(path.join(root, 'src/assets', file)),
));
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap(
  (entry) => entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)],
);
for (const file of walk(output)) {
  assert.ok(!legacyHashes.has(hash(file)), `Recurso antiguo no permitido en iOS: ${file}`);
  if (/\.(?:css|html)$/.test(file)) {
    assert.ok(!/https:\/\/fonts\.(?:googleapis|gstatic)\.com/.test(readFileSync(file, 'utf8')),
      `iOS no debe descargar tipografías externas: ${file}`);
  }
  if (file.endsWith('.js')) {
    assert.ok(!/https:\/\/(?:ipapi\.co|nominatim\.openstreetmap\.org)\//.test(readFileSync(file, 'utf8')),
      `El bundle iOS no debe usar los proveedores de Android/web: ${file}`);
  }
}
assert.equal(hash(path.join(output, 'default-bg.jpg')),
  hash(path.join(root, 'src/assets/default-bg-ios.jpg')));
assert.equal(readFileSync(path.join(output, 'privacy.html'), 'utf8'),
  readFileSync(path.join(root, 'public/privacy-ios.html'), 'utf8'));
console.log('Bundle iOS: bandera nueva, política específica y fuentes locales verificadas.');
