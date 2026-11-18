import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { incomingDocumentClient, importError, type IncomingDocumentsPlugin } from './incoming-documents';
import { LIMITS, ReaError, validate } from './files';

function fixture() {
  let handler: (event: { id: string }) => void = () => {};
  const released: string[] = [];
  let removed = 0;
  const plugin: IncomingDocumentsPlugin = {
    addListener: async (_, callback) => {
      handler = callback;
      // Capacitor replays events retained before JavaScript subscribed.
      callback({ id: 'cold' });
      return { remove: async () => { removed++; } };
    },
    getPending: async () => ({ id: 'cold' }),
    openDocument: async () => ({ name: 'adjunto.pdf', size: 8, fileUri: 'file:///cache/document.tmp' }),
    releaseDocument: async ({ id }) => { released.push(id); },
  };
  const client = () => incomingDocumentClient(plugin, () => true, () => '/local-copy',
    async (url) => { assert.equal(url, '/local-copy'); return new Response('%PDF-1.7'); });
  return { plugin, client, released, emit: (id: string) => handler({ id }), removed: () => removed };
}

test('cold start is delivered once; open app receives subsequent documents', async () => {
  const f = fixture();
  const received: string[] = [];
  const stop = await f.client().watch((id) => received.push(id));
  f.emit('cold');
  f.emit('warm');
  assert.deepEqual(received, ['cold', 'warm']);
  stop();
  f.emit('after-unmount');
  assert.equal(received.length, 2);
  assert.equal(f.removed(), 1);
});

test('web never invokes native attachment methods', async () => {
  const f = fixture();
  f.plugin.addListener = async () => { throw new Error('Native access on web'); };
  const stop = await incomingDocumentClient(f.plugin, () => false).watch(() => assert.fail());
  stop();
});

test('pending lookup failure removes the listener', async () => {
  const f = fixture();
  f.plugin.getPending = async () => { throw new Error('bridge unavailable'); };
  await assert.rejects(f.client().watch(() => {}), /bridge unavailable/);
  assert.equal(f.removed(), 1);
});

test('external import validates bytes and releases its temporary copy', async () => {
  const f = fixture();
  const result = await f.client().read('cold');
  assert.equal(result.kind, 'pdf');
  assert.equal(result.name, 'adjunto.pdf');
  assert.deepEqual(f.released, ['cold']);
});

test('unavailable or expired grants are visible and always released', async () => {
  for (const code of ['ACCESS', 'READ', 'REPLACED']) {
    const f = fixture();
    f.plugin.openDocument = async () => { throw { code, message: 'Vuelve a abrir el adjunto desde la app de origen.' }; };
    await assert.rejects(f.client().read('cold'), (e: unknown) =>
      e instanceof ReaError && e.message.includes('app de origen'));
    assert.deepEqual(f.released, ['cold']);
  }
});

test('invalid or oversized metadata cannot start reading bytes', async () => {
  for (const [name, size] of [['a.xls', 8], ['a.xlsx', LIMITS.xlsxBytes + 1], ['a.pdf', 0]] as const) {
    const f = fixture();
    f.plugin.openDocument = async () => ({ name, size, fileUri: 'file:///cache/a' });
    const client = incomingDocumentClient(f.plugin, () => true, (uri) => uri,
      async () => { assert.fail('Should reject before fetch'); });
    await assert.rejects(client.read('cold'), ReaError);
    assert.deepEqual(f.released, ['cold']);
  }
});

test('renamed, truncated and unreadable temporary copies are rejected', async () => {
  for (const response of [new Response('not a pdf'), new Response('%PDF'), new Response('', { status: 404 })]) {
    const f = fixture();
    const client = incomingDocumentClient(f.plugin, () => true, (uri) => uri, async () => response);
    await assert.rejects(client.read('cold'), ReaError);
    assert.deepEqual(f.released, ['cold']);
  }
});

test('all formats share their existing limits and error categories', () => {
  assert.equal(validate('a.docx', LIMITS.pdfDocxBytes), 'docx');
  assert.equal(validate('a.pdf', LIMITS.pdfDocxBytes), 'pdf');
  assert.equal(validate('a.xlsx', LIMITS.xlsxBytes), 'xlsx');
  for (const size of [-1, NaN, Infinity]) assert.throws(() => validate('a.pdf', size), ReaError);
  assert.equal(importError({ code: 'TOO_LARGE' }).kind, 'toolarge');
  assert.equal(importError({ code: 'UNSUPPORTED' }).kind, 'unsupported');
  assert.equal(importError({ code: 'CORRUPT' }).kind, 'corrupt');
});

test('valid DOCX and XLSX attachments use their respective existing reader kinds', async () => {
  const { default: ExcelJS } = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.addWorksheet('Local').addRow(['ReaDoc', 42]);
  const xlsx = new Uint8Array(await workbook.xlsx.writeBuffer());
  // Minimal DOCX: content types, root relationships and a single paragraph.
  const docx = Buffer.from(
    'UEsDBBQAAAAIAK5ocl3GEnoHrAAAAPEAAAATAAAAW0NvbnRlbnRfVHlwZXNdLnhtbF2Puw7CMAxFf6XKihoXBgaUlIEdGPgBK3HbiOahJBT4exKQOjBax/dcWxxfdm4Wisl4J9mWd+zYi9s7UGoKcUmyKedwAEhqIouJ+0CukMFHi7mMcYSA6o4jwa7r9qC8y+Rym6uD9eJS5NFoaq4Y8xktSQZPHzVorx62bPJiY83pF6vNkmEIs1GYy02wOP3X2fphMIrWfLWF6BWlZNxoZ74Si8Ztqh56Ad+n+g9QSwMEFAAAAAgArmhyXV8zlVKVAAAABwEAAAsAAABfcmVscy8ucmVsc43POw7CMAwG4KtEPkCdMjCgpl1YuiIuECVuU9E85ITX7cnAQBEDo3//+ix3w8Ov4kaclxgUtI2Eoe9OtOpSg+yWlEVthKzAlZIOiNk48jo3MVGomymy16WOPGPS5qJnwp2Ue+RPA7amGK0CHm0L4vxM9I8dp2kxdIzm6imUHye+GlXWPFNRcI9s0b7jprKAfYebF/sXUEsDBBQAAAAIAK5ocl3paclvhwAAALMAAAARAAAAd29yZC9kb2N1bWVudC54bWxFzkEOAiEMBdCrEA4wHV24IAyz8QTeAAFnSICSgqK3F8aFm9e0P20q13cM7OWoeEwLP00zX5VswqJ5Rpcq63Eqoi18rzULgGJ2F3WZMLvU' +
    'swdS1LW3tEFDspnQuFJ82mKA8zxfIGqf+Dh5R/sZNQ9oUNXN6SsaFtDoIGFMhnSYD39b8P9IfQFQSwECFAMUAAAACACuaHJdxhJ6B6wAAADxAAAAEwAAAAAAAAAAAAAAgAEAAAAAW0NvbnRlbnRfVHlwZXNdLnhtbFBLAQIUAxQAAAAIAK5ocl1fM5VSlQAAAAcBAAALAAAAAAAAAAAAAACAAd0AAABfcmVscy8ucmVsc1BLAQIUAxQAAAAIAK5ocl3paclvhwAAALMAAAARAAAAAAAAAAAAAACAAZsBAAB3b3JkL2RvY3VtZW50LnhtbFBLBQYAAAAAAwADALkAAABRAgAAAAA=',
    'base64',
  );
  for (const [kind, bytes] of [['docx', docx], ['xlsx', xlsx]] as const) {
    const f = fixture();
    f.plugin.openDocument = async () => ({ name: `adjunto.${kind}`, size: bytes.byteLength, fileUri: 'file:///cache/office' });
    const client = incomingDocumentClient(f.plugin, () => true, (uri) => uri,
      async () => new Response(Uint8Array.from(bytes)));
    assert.equal((await client.read('office')).kind, kind);
    assert.deepEqual(f.released, ['office']);
    const wrongName = kind === 'docx' ? 'renombrado.xlsx' : 'renombrado.docx';
    const data = Uint8Array.from(bytes).buffer;
    assert.throws(() => validate(wrongName, data.byteLength, data), ReaError);
  }
});
