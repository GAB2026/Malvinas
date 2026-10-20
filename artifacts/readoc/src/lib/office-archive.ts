/**
 * Inspect ZIP metadata before decompression. Office files are untrusted input;
 * a small compressed file can otherwise expand beyond a phone's memory.
 */
export function inspectOfficeArchive(data: ArrayBuffer, kind: 'docx' | 'xlsx'): 'ok' | 'large' | 'invalid' {
  const view = new DataView(data);
  let end = -1;
  for (let p = data.byteLength - 22; p >= Math.max(0, data.byteLength - 65557); p--) {
    if (view.getUint32(p, true) === 0x06054b50 && p + 22 + view.getUint16(p + 20, true) === data.byteLength) {
      end = p;
      break;
    }
  }
  if (end < 0) return 'invalid';
  const count = view.getUint16(end + 10, true);
  if (count === 65535 || count > 20000) return 'large';
  let pos = view.getUint32(end + 16, true);
  let total = 0;
  let contentTypes = false;
  let document = false;
  const decoder = new TextDecoder();
  for (let i = 0; i < count; i++) {
    if (pos + 46 > end || view.getUint32(pos, true) !== 0x02014b50) return 'invalid';
    const size = view.getUint32(pos + 24, true);
    total += size;
    if (size > 64 * 1024 * 1024 || total > 128 * 1024 * 1024) return 'large';
    const nameSize = view.getUint16(pos + 28, true);
    const next = pos + 46 + nameSize + view.getUint16(pos + 30, true) + view.getUint16(pos + 32, true);
    if (next > end) return 'invalid';
    const name = decoder.decode(new Uint8Array(data, pos + 46, nameSize));
    if (name === '[Content_Types].xml') contentTypes = true;
    if (name === (kind === 'docx' ? 'word/document.xml' : 'xl/workbook.xml')) document = true;
    pos = next;
  }
  return contentTypes && document ? 'ok' : 'invalid';
}
