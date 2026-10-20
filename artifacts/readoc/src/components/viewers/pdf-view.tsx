import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { ReaError } from '@/lib/files';
import { Skeleton } from './skeleton';

export default function PdfView({ data, zoom, onError }: { data: ArrayBuffer; zoom: number; onError: (e: ReaError) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(true);
  const errRef = useRef(onError);
  errRef.current = onError;

  useEffect(() => {
    let dead = false;
    let task: { promise: Promise<PDFDocumentProxy>; destroy: () => Promise<void> } | null = null;
    let loaded: PDFDocumentProxy | null = null;
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
        if (dead) return;
        pdfjs.GlobalWorkerOptions.workerSrc = worker;
        const assets = `${import.meta.env.BASE_URL}pdf-assets/`;
        task = pdfjs.getDocument({
          data: new Uint8Array(data.slice(0)), enableXfa: false,
          disableFontFace: false, useSystemFonts: false,
          cMapUrl: `${assets}cmaps/`, cMapPacked: true,
          standardFontDataUrl: `${assets}standard_fonts/`, wasmUrl: `${assets}wasm/`,
        });
        loaded = await task.promise;
        if (dead) return;
        setDoc(loaded);
      } catch (e) {
        if (dead) return;
        const n = (e as { name?: string })?.name;
        errRef.current(n === 'PasswordException'
          ? new ReaError('password', 'Este PDF está protegido con contraseña. ReaDoc no puede abrirlo.')
          : new ReaError('corrupt', 'No se pudo leer el PDF. Puede estar dañado.'));
      }
    })();
    return () => {
      dead = true;
      setDoc(null);
      void task?.destroy().catch(() => {});
    };
  }, [data]);

  useEffect(() => {
    if (!doc) return;
    let dead = false;
    let rt: RenderTask | null = null;
    setBusy(true);
    (async () => {
      try {
        const p = await doc.getPage(page);
        if (dead) { p.cleanup(); return; }
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const base = p.getViewport({ scale: 1 });
        const fit = Math.min((window.innerWidth - 16) / base.width, 2.5);
        const vp = p.getViewport({ scale: fit * zoom * dpr });
        const c = canvas.current!;
        if (vp.width * vp.height > 16_000_000) {
          errRef.current(new ReaError('toolarge', 'La página es demasiado grande para mostrarla. Reduce el zoom.'));
          return;
        }
        c.width = Math.floor(vp.width);
        c.height = Math.floor(vp.height);
        c.style.width = `${Math.floor(vp.width / dpr)}px`;
        c.style.height = `${Math.floor(vp.height / dpr)}px`;
        rt = p.render({ canvasContext: c.getContext('2d')!, viewport: vp, canvas: c });
        await rt.promise;
        if (!dead) setBusy(false);
        p.cleanup();
      } catch (e) {
        if ((e as { name?: string })?.name === 'RenderingCancelledException' || dead) return;
        errRef.current(new ReaError('corrupt', 'No se pudo dibujar la página.'));
      }
    })();
    return () => { dead = true; rt?.cancel(); };
  }, [doc, page, zoom]);

  if (!doc) return <Skeleton label="Abriendo PDF…" />;
  const go = (n: number) => setPage(Math.min(doc.numPages, Math.max(1, n)));
  return (
    <div className="flex flex-col h-full" data-testid="view-pdf">
      <div className="flex-1 overflow-auto bg-secondary/60 p-2">
        <canvas ref={canvas} className={`mx-auto bg-white shadow-md transition-opacity ${busy ? 'opacity-60' : 'opacity-100'}`} aria-label={`Página ${page} de ${doc.numPages}`} />
      </div>
      <div className="flex items-center justify-center gap-4 border-t bg-background p-2">
        <button aria-label="Página anterior" data-testid="button-prev" disabled={page <= 1} onClick={() => go(page - 1)} className="size-11 grid place-items-center rounded-full bg-secondary disabled:opacity-40 active:scale-90 transition-transform"><ChevronLeft /></button>
        <span className="text-sm tabular-nums min-w-24 text-center" data-testid="text-page">Página {page} / {doc.numPages}</span>
        <button aria-label="Página siguiente" data-testid="button-next" disabled={page >= doc.numPages} onClick={() => go(page + 1)} className="size-11 grid place-items-center rounded-full bg-secondary disabled:opacity-40 active:scale-90 transition-transform"><ChevronRight /></button>
      </div>
    </div>
  );
}
