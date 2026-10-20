import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { validate, ReaError, kindOf } from './files';
import { inspectOfficeArchive } from './office-archive';

test('supported and legacy extensions are explicit', () => {
  assert.equal(kindOf('Informe.DOCX'), 'docx');
  assert.equal(kindOf('datos.xlsx'), 'xlsx');
  assert.equal(kindOf('archivo.PDF'), 'pdf');
  assert.throws(() => validate('viejo.doc', 10), (e) => e instanceof ReaError && e.kind === 'unsupported');
});
test('empty, oversized and renamed files fail before rendering', () => {
  assert.throws(() => validate('a.pdf', 0));
  assert.throws(() => validate('a.xlsx', 13 * 1024 * 1024));
  assert.throws(() => validate('a.pdf', 5, new TextEncoder().encode('hello').buffer));
  assert.equal(validate('a.pdf', 8, new TextEncoder().encode('%PDF-1.7').buffer), 'pdf');
});
test('truncated archives cannot reach Office decompressors', () => {
  for (const size of [0, 1, 2, 21, 22, 100]) {
    assert.equal(inspectOfficeArchive(new ArrayBuffer(size), 'docx'), 'invalid');
  }
});
test('archive bomb metadata is rejected before extracting', () => {
  const bytes = new ArrayBuffer(68);
  const v = new DataView(bytes);
  v.setUint32(0, 0x02014b50, true);
  v.setUint32(24, 200 * 1024 * 1024, true);
  v.setUint32(46, 0x06054b50, true);
  v.setUint16(56, 1, true);
  assert.equal(inspectOfficeArchive(bytes, 'xlsx'), 'large');
});
