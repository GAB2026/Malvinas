import { useEffect, useRef, useState } from 'react';
import { ReaError } from '@/lib/files';
import { Skeleton } from './skeleton';

export default function DocxView({ data, zoom, onError }: { data: ArrayBuffer; zoom: number; onError: (e: ReaError) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const errRef = useRef(onError);
  errRef.current = onError;

  useEffect(() => {
    let dead = false;
    const el = host.current!;
    (async () => {
      try {
        const { renderAsync } = await import('docx-preview');
        await renderAsync(data, el, undefined, {
          inWrapper: true, ignoreWidth: false, ignoreHeight: true, breakPages: true,
          useBase64URL: true, renderHeaders: true, renderFooters: true, renderFootnotes: true,
          experimental: false, trimXmlDeclaration: true,
        });
        if (dead) return;
        el.querySelectorAll('a').forEach((a) => {
          const h = a.getAttribute('href') || '';
          if (!h.startsWith('#')) { a.removeAttribute('href'); a.style.pointerEvents = 'none'; }
        });
        el.querySelectorAll('img').forEach((i) => {
          const s = i.getAttribute('src') || '';
          if (!s.startsWith('data:') && !s.startsWith('blob:')) i.removeAttribute('src');
        });
        setLoading(false);
      } catch {
        if (!dead) errRef.current(new ReaError('corrupt', 'No se pudo leer el documento. Puede estar dañado o protegido con contraseña.'));
      }
    })();
    return () => { dead = true; el.innerHTML = ''; };
  }, [data]);

  return (
    <div className="overflow-auto h-full bg-secondary/60 px-2" data-testid="view-docx">
      {loading && <Skeleton label="Preparando documento…" />}
      <div className="docx-host min-w-max mx-auto" data-print-content={loading ? undefined : ''} ref={host} style={{ zoom }} />
    </div>
  );
}
