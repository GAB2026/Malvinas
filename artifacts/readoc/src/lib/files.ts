import { inspectOfficeArchive } from './office-archive';

export type Kind = 'pdf' | 'docx' | 'xlsx';
export type ErrKind = 'corrupt' | 'password' | 'unsupported' | 'toolarge' | 'generic';

export class ReaError extends Error {
  kind: ErrKind;
  constructor(kind: ErrKind, message: string) {
    super(message);
    this.kind = kind;
  }
}

export const LIMITS = {
  pdfDocxBytes: 40 * 1024 * 1024,
  xlsxBytes: 12 * 1024 * 1024,
  xlsxSheets: 30,
  xlsxCols: 60,
  xlsxCells: 40000,
  xlsxRows: 2000,
  recentBytes: 25 * 1024 * 1024,
  recentCount: 6,
};

export function fmtSize(n: number) {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function kindOf(name: string): Kind | null {
  const e = name.toLowerCase().split('.').pop();
  return e === 'pdf' || e === 'docx' || e === 'xlsx' ? e : null;
}

export function validate(name: string, size: number, buf?: ArrayBuffer): Kind {
  if (!Number.isSafeInteger(size) || size < 0 || (buf && buf.byteLength !== size))
    throw new ReaError('corrupt', 'El tamaño del archivo no es válido o el documento está incompleto.');
  const kind = kindOf(name);
  if (!kind) {
    const e = name.toLowerCase().split('.').pop();
    if (e === 'doc' || e === 'xls')
      throw new ReaError('unsupported', 'Los formatos antiguos .doc y .xls no son compatibles. Guárdalo como .docx o .xlsx.');
    throw new ReaError('unsupported', 'Este tipo de archivo no es compatible. Usa .docx, .xlsx o .pdf.');
  }
  const max = kind === 'xlsx' ? LIMITS.xlsxBytes : LIMITS.pdfDocxBytes;
  if (size > max)
    throw new ReaError('toolarge', `El archivo pesa ${fmtSize(size)} y el límite para ${kind.toUpperCase()} es ${fmtSize(max)}.`);
  if (size === 0) throw new ReaError('corrupt', 'El archivo está vacío.');
  if (buf) {
    const h = new Uint8Array(buf.slice(0, 5));
    const s = String.fromCharCode(...h);
    const okPdf = s.startsWith('%PDF');
    const okZip = s.startsWith('PK');
    if ((kind === 'pdf' && !okPdf) || (kind !== 'pdf' && !okZip)) {
      if (h[0] === 0xd0 && h[1] === 0xcf)
        throw new ReaError('password', 'El archivo parece estar cifrado con contraseña. ReaDoc no puede abrir archivos protegidos.');
      throw new ReaError('corrupt', 'El contenido no coincide con la extensión. El archivo puede estar dañado.');
    }
    if (kind !== 'pdf') {
      const result = inspectOfficeArchive(buf, kind);
      if (result === 'large')
        throw new ReaError('toolarge', 'El documento requiere demasiada memoria al descomprimirse para abrirlo con seguridad.');
      if (result === 'invalid')
        throw new ReaError('corrupt', 'No se encontró un documento Office válido dentro del archivo.');
    }
  }
  return kind;
}
