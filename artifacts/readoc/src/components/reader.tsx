import { lazy, Suspense, useRef, useState } from 'react';
import { ArrowLeft, Minus, Plus, AlertTriangle, Printer } from 'lucide-react';
import { ReaError, type Kind } from '@/lib/files';
import { printDocument } from '@/lib/printing';

const Pdf = lazy(() => import('./viewers/pdf-view'));
const Docx = lazy(() => import('./viewers/docx-view'));
const Xlsx = lazy(() => import('./viewers/xlsx-view'));

export interface OpenDoc { id?: string; name: string; kind: Kind; data: ArrayBuffer; notice?: string }

export function ErrorState({ error, onBack }: { error: ReaError; onBack: () => void }) {
  const title = { corrupt: 'Archivo dañado', password: 'Archivo protegido', unsupported: 'Formato no compatible', toolarge: 'Archivo demasiado grande', generic: 'Algo salió mal' }[error.kind];
  return (
    <div className="min-h-full grid place-items-center p-8 text-center rise" role="alert" data-testid="status-error">
      <div className="max-w-sm">
        <div className="mx-auto mb-5 size-16 rounded-full bg-accent text-accent-foreground grid place-items-center"><AlertTriangle /></div>
        <h2 className="text-2xl font-serif mb-2">{title}</h2>
        <p className="text-muted-foreground mb-6">{error.message}</p>
        <button onClick={onBack} data-testid="button-error-back" className="min-h-12 px-6 rounded-full bg-primary text-primary-foreground active:scale-95 transition-transform">Elegir otro archivo</button>
      </div>
    </div>
  );
}

export default function Reader({ doc, onBack }: { doc: OpenDoc; onBack: () => void }) {
  const [zoom, setZoom] = useState(1);
  const [err, setErr] = useState<ReaError | null>(null);
  const [printing, setPrinting] = useState(false);
  const [printError, setPrintError] = useState('');
  const content = useRef<HTMLElement>(null);
  const print = async () => {
    if (!content.current || printing) return;
    setPrintError('');
    setPrinting(true);
    try { await printDocument(doc, content.current); }
    catch (e) { setPrintError((e as Error).message || 'No se pudo abrir la impresión.'); }
    finally { setPrinting(false); }
  };
  const z = (d: number) => setZoom((v) => Math.min(3, Math.max(0.5, Math.round((v + d) * 10) / 10)));
  const props = { data: doc.data, zoom, onError: setErr };
  const btn = 'size-11 grid place-items-center rounded-full hover:bg-secondary active:scale-90 transition-transform disabled:opacity-40';
  return (
    <div className="h-[100dvh] flex flex-col bg-background">
      <header className="flex items-center gap-1 px-2 border-b bg-card" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <button className={btn} onClick={onBack} aria-label="Volver" data-testid="button-back"><ArrowLeft /></button>
        <h1 className="flex-1 min-w-0 truncate text-base font-medium" title={doc.name} data-testid="text-filename">{doc.name}</h1>
        <button className={btn} disabled={printing || !!err} onClick={print} aria-label="Imprimir" title="Imprimir" data-testid="button-print"><Printer className="size-5" /></button>
        <button className={btn} disabled={zoom <= 0.5} onClick={() => z(-0.1)} aria-label="Reducir zoom" data-testid="button-zoom-out"><Minus /></button>
        <span className="text-xs w-10 text-center tabular-nums" data-testid="text-zoom">{Math.round(zoom * 100)}%</span>
        <button className={btn} disabled={zoom >= 3} onClick={() => z(0.1)} aria-label="Aumentar zoom" data-testid="button-zoom-in"><Plus /></button>
      </header>
      {doc.notice && <p role="status" className="bg-accent text-accent-foreground text-xs px-4 py-2">{doc.notice}</p>}
      {printing && <p role="status" className="text-xs px-4 py-2">Preparando impresión…</p>}
      {printError && <p role="alert" className="bg-accent text-accent-foreground text-sm px-4 py-2">{printError}</p>}
      <main ref={content} className="flex-1 min-h-0 overflow-auto">
        {err ? <ErrorState error={err} onBack={onBack} /> : (
          <Suspense fallback={<p className="p-6 text-muted-foreground shimmer">Cargando visor…</p>}>
            {doc.kind === 'pdf' ? <Pdf {...props} /> : doc.kind === 'docx' ? <Docx {...props} /> : <Xlsx {...props} />}
          </Suspense>
        )}
      </main>
    </div>
  );
}
