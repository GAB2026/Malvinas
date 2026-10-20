import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from '@/components/error-boundary';
import Reader, { type OpenDoc } from '@/components/reader';
import Home from '@/pages/home';

function App() {
  const [doc, setDoc] = useState<OpenDoc | null>(null);
  const open = useCallback((d: OpenDoc) => { history.pushState({ reader: 1 }, ''); setDoc(d); }, []);
  const close = useCallback(() => { if (history.state?.reader) history.back(); else setDoc(null); }, []);
  useEffect(() => {
    const h = () => setDoc(null);
    window.addEventListener('popstate', h);
    return () => window.removeEventListener('popstate', h);
  }, []);
  return (
    <ErrorBoundary>
      {doc ? <Reader key={doc.name} doc={doc} onBack={close} /> : <Home onOpen={open} />}
    </ErrorBoundary>
  );
}

export default App;
