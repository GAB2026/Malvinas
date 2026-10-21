import { useCallback, useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from '@/components/error-boundary';
import Reader, { ErrorState, type OpenDoc } from '@/components/reader';
import Home from '@/pages/home';
import { ReaError } from '@/lib/files';
import { importError, readIncomingDocument, watchIncomingDocuments } from '@/lib/incoming-documents';

function App() {
  const [doc, setDoc] = useState<OpenDoc | null>(null);
  const [incoming, setIncoming] = useState(false);
  const [error, setError] = useState<ReaError | null>(null);
  const sequence = useRef(0);
  const open = useCallback((d: OpenDoc) => {
    if (!history.state?.reader) history.pushState({ reader: 1 }, '');
    setDoc(d);
  }, []);
  const close = useCallback(() => {
    sequence.current++;
    setIncoming(false);
    setError(null);
    if (history.state?.reader) history.back();
    else setDoc(null);
  }, []);
  useEffect(() => {
    const h = () => {
      sequence.current++;
      setDoc(null);
      setIncoming(false);
      setError(null);
    };
    window.addEventListener('popstate', h);
    return () => window.removeEventListener('popstate', h);
  }, []);
  useEffect(() => {
    let disposed = false;
    let stop: (() => void) | undefined;
    watchIncomingDocuments((id) => {
      const current = ++sequence.current;
      if (disposed) return;
      setDoc(null);
      setError(null);
      setIncoming(true);
      readIncomingDocument(id).then((result) => {
        if (!disposed && current === sequence.current) open(result);
      }).catch((e) => {
        if (!disposed && current === sequence.current) setError(importError(e));
      }).finally(() => {
        if (!disposed && current === sequence.current) setIncoming(false);
      });
    }).then((cleanup) => {
      if (disposed) cleanup();
      else stop = cleanup;
    }).catch((e) => { if (!disposed) setError(importError(e)); });
    return () => { disposed = true; sequence.current++; stop?.(); };
  }, [open]);
  return (
    <ErrorBoundary>
      {incoming ? (
        <div className="min-h-[100dvh] grid place-items-center p-8 text-center" role="status">
          <div>
            <h1 className="text-2xl font-serif mb-3">Abriendo adjunto…</h1>
            <p className="text-muted-foreground">Leyendo el archivo en tu dispositivo.</p>
            <button className="mt-6 min-h-12 px-6 rounded-full bg-primary text-primary-foreground" onClick={close}>Cancelar</button>
          </div>
        </div>
      ) : error ? <ErrorState error={error} onBack={close} />
        : doc ? <Reader key={doc.id || doc.name} doc={doc} onBack={close} /> : <Home onOpen={open} />}
    </ErrorBoundary>
  );
}

export default App;
