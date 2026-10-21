import { useEffect, useMemo, useRef, useState } from 'react';
import { LIMITS, ReaError } from '@/lib/files';
import { Skeleton } from './skeleton';

interface Cell { t: string; s: React.CSSProperties; a: boolean }
interface Sheet { name: string; rows: Cell[][]; totalRows: number; totalCols: number; cut: boolean }

const colName = (n: number) => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
const argb = (c?: { argb?: string }) => (c?.argb && c.argb.length === 8 ? `#${c.argb.slice(2)}` : undefined);

export default function XlsxView({ data, zoom, onError }: { data: ArrayBuffer; zoom: number; onError: (e: ReaError) => void }) {
  const [sheets, setSheets] = useState<Sheet[] | null>(null);
  const [skipped, setSkipped] = useState(0);
  const [active, setActive] = useState(0);
  const errRef = useRef(onError);
  errRef.current = onError;

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const ExcelJS = (await import('exceljs')).default;
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(data);
        const out: Sheet[] = [];
        const all = wb.worksheets;
        for (const ws of all.slice(0, LIMITS.xlsxSheets)) {
          const totalRows = ws.actualRowCount ? ws.rowCount : 0;
          const totalCols = ws.columnCount;
          const cols = Math.min(totalCols, LIMITS.xlsxCols);
          const nrows = Math.min(totalRows, LIMITS.xlsxRows, Math.floor(LIMITS.xlsxCells / Math.max(cols, 1)));
          const rows: Cell[][] = [];
          for (let r = 1; r <= nrows; r++) {
            const row = ws.getRow(r);
            const line: Cell[] = [];
            for (let c = 1; c <= cols; c++) {
              const cell = row.getCell(c);
              let t = '';
              try { t = cell.text ?? ''; } catch { t = ''; }
              const f = cell.font || {};
              const fill = cell.fill as { type?: string; fgColor?: { argb?: string } } | undefined;
              const al = cell.alignment || {};
              const isNum = typeof cell.value === 'number' || (cell.value && typeof cell.value === 'object' && 'result' in cell.value && typeof cell.value.result === 'number');
              line.push({
                t,
                a: false,
                s: {
                  fontWeight: f.bold ? 700 : undefined,
                  fontStyle: f.italic ? 'italic' : undefined,
                  textDecoration: f.underline ? 'underline' : undefined,
                  color: argb(f.color as { argb?: string }),
                  background: fill?.type === 'pattern' ? argb(fill.fgColor) : undefined,
                  textAlign: (al.horizontal as React.CSSProperties['textAlign']) || (isNum ? 'right' : 'left'),
                  whiteSpace: al.wrapText ? 'pre-wrap' : 'nowrap',
                },
              });
            }
            rows.push(line);
          }
          out.push({ name: ws.name, rows, totalRows, totalCols, cut: nrows < totalRows || cols < totalCols });
        }
        if (dead) return;
        if (!out.length) throw new Error('empty');
        setSkipped(Math.max(0, all.length - out.length));
        setSheets(out);
      } catch (e) {
        if (dead) return;
        const m = String((e as Error)?.message || '');
        errRef.current(/password|encrypt|CFB|Central Directory/i.test(m)
          ? new ReaError('password', 'El libro está protegido con contraseña o cifrado.')
          : new ReaError('corrupt', 'No se pudo leer la hoja de cálculo. Puede estar dañada.'));
      }
    })();
    return () => { dead = true; };
  }, [data]);

  const sh = sheets?.[active];
  const width = useMemo(() => (sh ? Math.max(...sh.rows.map((r) => r.length), 0) : 0), [sh]);
  if (!sheets || !sh) return <Skeleton label="Leyendo hoja de cálculo…" />;

  return (
    <div className="flex flex-col h-full" data-testid="view-xlsx">
      <div className="px-3 py-2 text-xs bg-accent text-accent-foreground" data-testid="text-xlsx-note">
        Se muestran los valores guardados; las fórmulas y macros no se ejecutan.
        {' Al imprimir se usa únicamente la hoja seleccionada.'}
        {sh.cut && ` Vista limitada: ${sh.rows.length} de ${sh.totalRows} filas, ${Math.min(sh.totalCols, LIMITS.xlsxCols)} de ${sh.totalCols} columnas.`}
        {skipped > 0 && ` ${skipped} hojas omitidas (máx. ${LIMITS.xlsxSheets}).`}
      </div>
      <div className="flex-1 overflow-auto bg-card">
        {sh.rows.length === 0 ? (
          <p data-print-content className="p-8 text-center text-muted-foreground">Esta hoja está vacía.</p>
        ) : (
          <table data-print-content className="border-collapse text-sm" style={{ zoom }}>
            <thead>
              <tr>
                <th className="sticky top-0 left-0 z-20 bg-muted w-10 border" />
                {Array.from({ length: width }, (_, i) => (
                  <th key={i} className="sticky top-0 z-10 bg-muted border px-3 py-1 text-xs font-medium text-muted-foreground min-w-[5rem]">{colName(i + 1)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sh.rows.map((r, ri) => (
                <tr key={ri}>
                  <th className="sticky left-0 z-10 bg-muted border px-2 text-xs font-medium text-muted-foreground">{ri + 1}</th>
                  {r.map((c, ci) => (
                    <td key={ci} className="border px-2 py-1 max-w-[18rem] overflow-hidden text-ellipsis align-top" style={c.s}>{c.t}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="flex gap-1 overflow-x-auto border-t bg-background p-2" role="tablist" aria-label="Hojas">
        {sheets.map((s, i) => (
          <button key={i} role="tab" aria-selected={i === active} onClick={() => setActive(i)} data-testid={`tab-sheet-${i}`}
            className={`shrink-0 rounded-full px-4 min-h-10 text-sm transition-colors active:scale-95 ${i === active ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'}`}>
            {s.name}
          </button>
        ))}
      </div>
    </div>
  );
}
